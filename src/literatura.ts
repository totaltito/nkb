export type ResultadoLiteratura = {
  id: string; titulo: string; autores: string; anio: string; revista: string; doi: string; pmid: string
  resumen: string; url: string; accesoAbierto: boolean; fuente: string; tipoEstudio: string
  relevanciaPregunta: 'directa' | 'parcial' | 'contextual' | 'por revisar'; relevanciaCaso: 'alta' | 'moderada' | 'por revisar'; notaClasificacion: string
}
export type ConsultaFuente = { fuente: string; consulta: string; descripcion: string; url?: string }
export type EstrategiaBusqueda = { pregunta: string; conceptos: string[][]; consultas: ConsultaFuente[]; fecha: string; advertencias: string[] }
export type ResultadoBusqueda = { resultados: ResultadoLiteratura[]; estrategia: EstrategiaBusqueda; fuentes: { nombre: string; estado: 'completada' | 'sin-resultados' | 'error'; detalle: string; url?: string }[] }
type Base = Omit<ResultadoLiteratura, 'tipoEstudio' | 'relevanciaPregunta' | 'relevanciaCaso' | 'notaClasificacion'> & { tipoFuente?: string }
type Grupo = { etiqueta: string; terminos: string[]; mesh?: string[] }

const diccionario: { re: RegExp; grupo: Grupo }[] = [
  { re: /estenosis mitral|mitral stenosis|mitral valve stenosis/i, grupo: { etiqueta: 'Estenosis mitral', terminos: ['mitral stenosis', 'mitral valve stenosis'], mesh: ['Mitral Valve Stenosis'] } },
  { re: /reemplazo valvular|sustituci[oó]n valvular|valve replacement/i, grupo: { etiqueta: 'Reemplazo valvular', terminos: ['heart valve replacement', 'heart valve prosthesis', 'valve surgery'], mesh: ['Heart Valve Prosthesis'] } },
  { re: /hemodin[aá]mic|hemodynamic/i, grupo: { etiqueta: 'Hemodinámica', terminos: ['hemodynamics', 'hemodynamic changes'], mesh: ['Hemodynamics'] } },
  { re: /presi[oó]n pulmonar|hipertensi[oó]n pulmonar|pulmonary pressure/i, grupo: { etiqueta: 'Presión pulmonar', terminos: ['pulmonary pressure', 'pulmonary hypertension'], mesh: ['Hypertension, Pulmonary'] } },
  { re: /aur[ií]cula izquierda|presi[oó]n auricular|left atrial/i, grupo: { etiqueta: 'Aurícula izquierda', terminos: ['left atrial pressure', 'left atrium'], mesh: ['Left Atrium'] } },
  { re: /cuidados de enfermer[ií]a|nursing care|nursing intervention/i, grupo: { etiqueta: 'Cuidados de enfermería', terminos: ['nursing care', 'nursing assessment', 'nursing interventions'], mesh: ['Nursing Care'] } },
  { re: /perioperator|perioperative|posoperator|postoperative|preoperator|preoperative/i, grupo: { etiqueta: 'Periodo perioperatorio', terminos: ['perioperative care', 'postoperative care', 'preoperative care'] } },
  { re: /fisiopatolog[ií]a|pathophysiolog/i, grupo: { etiqueta: 'Fisiopatología', terminos: ['pathophysiology'] } },
  { re: /anticoagul|anticoagulation/i, grupo: { etiqueta: 'Anticoagulación', terminos: ['anticoagulation', 'anticoagulant therapy'], mesh: ['Anticoagulants'] } },
]
const stop = new Set('como qué que cual cuáles cuales produce producen afecta afectan tiene tienen para sobre entre desde hasta después antes durante del las los una uno unos unas con sin por en el la de y o se es son al un a the and or of in on for to how what does do after before during'.split(' '))
function gruposDe(pregunta: string): Grupo[] {
  const detectados = diccionario.filter(x => x.re.test(pregunta)).map(x => x.grupo)
  const tokens = [...new Set(pregunta.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(t => t.length > 3 && !stop.has(t)))].slice(0, 6)
  if (detectados.length >= 2) return detectados
  if (detectados.length) {
    const extras = tokens.filter(t => !detectados.some(g => g.terminos.some(x => x.toLowerCase().includes(t))))
    return [...detectados, ...(extras.length ? [{ etiqueta: 'Otros términos', terminos: extras }] : [])]
  }
  return [{ etiqueta: 'Términos de la pregunta', terminos: tokens.length ? tokens : [pregunta.trim()] }]
}
const safe = (s: string) => s.replace(/[()[\]{}"]/g, ' ').replace(/\s+/g, ' ').trim()
const focosPorCategoria: Record<string, { terminos: string[]; mesh?: string[]; pubmedTypes?: string[]; descripcion: string }> = {
  fisiologia: { terminos: ['physiology', 'normal physiology', 'cardiovascular physiology'], mesh: ['Physiology'], descripcion: 'Prioriza funcionamiento normal y mecanismos fisiológicos.' },
  fisiopatologia: { terminos: ['pathophysiology', 'disease mechanisms', 'hemodynamic changes'], mesh: ['Pathophysiology'], descripcion: 'Prioriza mecanismos de enfermedad y consecuencias fisiopatológicas.' },
  tratamiento: { terminos: ['treatment', 'therapeutics', 'surgery', 'valve replacement'], mesh: ['Therapeutics'], descripcion: 'Prioriza tratamiento, procedimientos y resultados terapéuticos.' },
  cuidados: { terminos: ['nursing care', 'nursing assessment', 'nursing interventions', 'perioperative care'], mesh: ['Nursing Care'], descripcion: 'Prioriza cuidados, valoración e intervenciones de enfermería.' },
  farmacologia: { terminos: ['pharmacology', 'drug therapy', 'pharmacokinetics'], mesh: ['Pharmacology'], descripcion: 'Prioriza farmacología y tratamiento farmacológico.' },
  diagnostico: { terminos: ['diagnosis', 'diagnostic methods', 'diagnostic imaging'], mesh: ['Diagnosis'], descripcion: 'Prioriza evaluación y métodos diagnósticos.' },
  guias: { terminos: ['clinical practice guideline', 'practice guideline', 'guideline', 'consensus statement'], mesh: ['Practice Guidelines as Topic'], pubmedTypes: ['Guideline', 'Practice Guideline'], descripcion: 'Prioriza guías clínicas y consensos; revisa vigencia, población y ámbito.' },
  revisiones: { terminos: ['systematic review', 'meta-analysis', 'Cochrane review'], mesh: ['Systematic Reviews as Topic', 'Meta-Analysis'], pubmedTypes: ['Systematic Review', 'Meta-Analysis'], descripcion: 'Prioriza revisiones sistemáticas y metaanálisis; incluye una búsqueda de Cochrane indexada en PubMed.' },
  general: { terminos: [], descripcion: 'Búsqueda general guiada por la pregunta.' },
}
export function generarEstrategiaBusqueda(pregunta: string, categoria = 'general', incluirCasos = false): EstrategiaBusqueda {
  const p = pregunta.trim()
  if (p.length < 3) throw new Error('La pregunta es demasiado breve para construir una búsqueda.')
  const gs = gruposDe(p)
  const base = (categoria === 'fisiologia' || categoria === 'fisiopatologia') ? gs.filter(g => g.etiqueta !== 'Reemplazo valvular') : gs
  const nucleo = base.length ? base : gs
  const pmGrupos = nucleo.map(g => '(' + [...(g.mesh ?? []).map(m => '"' + m + '"[Mesh]'), ...g.terminos.map(t => '"' + safe(t) + '"[tiab]')].join(' OR ') + ')').join(' AND ')
  const epGrupos = nucleo.map(g => 'TITLE_ABS:(' + g.terminos.map(t => '"' + safe(t) + '"').join(' OR ') + ')').join(' AND ')
  const foco = focosPorCategoria[categoria] ?? focosPorCategoria.general
  const terminosPubmed = [...(foco.mesh ?? []).map(m => '"' + m + '"[Mesh]'), ...foco.terminos.map(t => '"' + safe(t) + '"[tiab]'), ...(foco.pubmedTypes ?? []).map(t => '"' + t + '"[pt]')]
  const pmFoco = terminosPubmed.length ? ' AND (' + terminosPubmed.join(' OR ') + ')' : ''
  const epFoco = foco.terminos.length ? ' AND TITLE_ABS:(' + foco.terminos.map(t => '"' + safe(t) + '"').join(' OR ') + ')' : ''
  const solicitudCasos = /case report|case series|reportes? de casos?|series? de casos?/i.test(p)
  const excluirPubmed = !incluirCasos && !solicitudCasos ? ' NOT (Case Reports[pt] OR "case report"[ti] OR "case series"[ti])' : ''
  const excluirEpmc = !incluirCasos && !solicitudCasos ? ' NOT (PUB_TYPE:"case report" OR TITLE:"case report" OR TITLE:"case series")' : ''
  return {
    pregunta: p, conceptos: nucleo.map(g => g.terminos),
    consultas: [
      { fuente: 'PubMed', consulta: pmGrupos + pmFoco + excluirPubmed, descripcion: foco.descripcion + (excluirPubmed ? ' Excluye reportes y series de casos por defecto.' : ' Incluye reportes/series porque se solicitaron.') },
      { fuente: 'Europe PMC', consulta: epGrupos + epFoco + excluirEpmc, descripcion: foco.descripcion + (excluirEpmc ? ' Excluye reportes y series de casos por defecto.' : ' Incluye reportes/series porque se solicitaron.') },
      { fuente: 'OpenAlex', consulta: [...nucleo.flatMap(g => g.terminos), ...foco.terminos].slice(0, 8).join(' '), descripcion: 'Búsqueda por relevancia temática. ' + foco.descripcion + ' Los tipos se revisan tras recuperar registros.' },
      { fuente: 'Crossref', consulta: (p + ' ' + foco.terminos.slice(0, 2).join(' ')).trim(), descripcion: 'Consulta bibliográfica complementaria. ' + foco.descripcion + ' Los tipos se revisan tras recuperar registros.' },
      { fuente: 'SciELO', consulta: p, descripcion: 'Busca literatura de revistas de la Red SciELO, con especial valor para investigación latinoamericana y publicaciones en español y portugués.', url: 'https://search.scielo.org/?' + new URLSearchParams({ q: p, lang: 'es' }).toString() },
    ],
    fecha: new Date().toISOString(),
    advertencias: ['La categoría orienta la búsqueda, pero no sustituye la lectura del título, resumen y texto completo.', 'Los reportes y series de casos se excluyen por defecto cuando el tipo está identificado; registros sin tipo identificable pueden requerir revisión.', 'No se aplican exclusiones NOT sobre otros diseños para evitar perder estudios pertinentes.', 'La calidad metodológica no puede determinarse de forma fiable solo por metadatos; requiere evaluación humana.'],
  }
}
function inferirTipo(texto: string): string {
  const t = texto.toLowerCase()
  if (/systematic review/.test(t)) return 'Revisión sistemática (preliminar)'
  if (/meta-analysis|meta analysis/.test(t)) return 'Metaanálisis (preliminar)'
  if (/randomized controlled trial|randomised controlled trial|clinical trial/.test(t)) return 'Ensayo clínico (preliminar)'
  if (/cohort study|prospective cohort|retrospective cohort/.test(t)) return 'Estudio de cohorte (preliminar)'
  if (/case.control study/.test(t)) return 'Casos y controles (preliminar)'
  if (/cross.sectional/.test(t)) return 'Estudio transversal (preliminar)'
  if (/case report/.test(t)) return 'Reporte de caso (preliminar)'
  if (/case series/.test(t)) return 'Serie de casos (preliminar)'
  if (/practice guideline|clinical guideline|guideline/.test(t)) return 'Guía clínica (preliminar)'
  return 'No identificado en los metadatos'
}
function clasificar(r: Base, gs: Grupo[], contextoCaso: string): ResultadoLiteratura {
  const t = `${r.titulo} ${r.resumen} ${r.tipoFuente ?? ''}`.toLowerCase()
  const gruposCoincidentes = gs.filter(g => g.terminos.some(x => t.includes(x.toLowerCase()))).length
  const relevanciaPregunta: ResultadoLiteratura['relevanciaPregunta'] = gruposCoincidentes === gs.length ? 'directa' : gruposCoincidentes > 0 ? 'parcial' : 'por revisar'
  const gruposCaso = gruposDe(contextoCaso)
  const gruposCasoCoincidentes = gruposCaso.filter(g => g.terminos.some(x => t.includes(x.toLowerCase()))).length
  const esGrupoGenerico = gruposCaso.length === 1 && gruposCaso[0].etiqueta === 'Términos de la pregunta'
  const minimoAlta = esGrupoGenerico ? 2 : Math.min(2, gruposCaso.length)
  const relevanciaCaso: ResultadoLiteratura['relevanciaCaso'] = gruposCasoCoincidentes >= minimoAlta ? 'alta' : gruposCasoCoincidentes > 0 ? 'moderada' : 'por revisar'
  return { ...r, tipoEstudio: inferirTipo(t), relevanciaPregunta, relevanciaCaso, notaClasificacion: 'Evaluación automática preliminar basada en título y resumen disponible. Calidad metodológica pendiente de revisión humana.' }
}
type Epmc = { id?: string; source?: string; title?: string; authorString?: string; firstPublicationDate?: string; journalTitle?: string; doi?: string; pmid?: string; abstractText?: string; isOpenAccess?: string; pubTypeList?: { pubType?: string[] }; fullTextUrlList?: { fullTextUrl?: { url?: string }[] } }
export function normalizarResultadosEuropePmc(datos: unknown): Base[] {
  if (!datos || typeof datos !== 'object' || !Array.isArray((datos as any).resultList?.result)) throw new Error('La fuente respondió con un formato que no se pudo reconocer.')
  return ((datos as any).resultList.result as Epmc[]).flatMap(r => {
    const titulo = r.title?.trim()
    if (!titulo) return []
    const doi = r.doi?.trim() ?? '', pmid = r.pmid?.trim() ?? ''
    const url = r.fullTextUrlList?.fullTextUrl?.find(x => x.url)?.url || (pmid ? `https://europepmc.org/article/MED/${encodeURIComponent(pmid)}` : doi ? `https://doi.org/${encodeURIComponent(doi)}` : '')
    return [{ id: `${r.source ?? 'EuropePMC'}:${r.id ?? pmid ?? doi ?? titulo}`, titulo, autores: r.authorString?.trim() ?? '', anio: r.firstPublicationDate?.slice(0,4) ?? '', revista: r.journalTitle?.trim() ?? '', doi, pmid, resumen: r.abstractText?.trim() ?? '', url, accesoAbierto: r.isOpenAccess === 'Y', fuente: 'Europe PMC', tipoFuente: (r.pubTypeList?.pubType ?? []).join('; ') }]
  })
}
async function json(url: string, fuente: string): Promise<any> {
  let r: Response
  try { r = await fetch(url, { headers: { Accept: 'application/json' } }) } catch { throw new Error(`No se pudo conectar con ${fuente}. Comprueba tu conexión.`) }
  if (!r.ok) throw new Error(`${fuente} respondió HTTP ${r.status}.`)
  try { return await r.json() } catch { throw new Error(`${fuente} devolvió datos ilegibles.`) }
}
function decodificarXml(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim()
}
function campoXml(item: string, campo: string): string {
  const etiqueta = campo.replace(':', '\\:')
  const re = new RegExp('<(?:[\\w.-]+:)?' + etiqueta + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?' + etiqueta + '>', 'i')
  const valor = item.match(re)?.[1] ?? ''
  // CDATA debe extraerse antes de retirar etiquetas: el delimitador <![CDATA[...]]>
  // no es HTML y, si se elimina primero, desaparece también el contenido.
  const conCdata = valor.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  const texto = conCdata.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  return decodificarXml(texto)
}
export function normalizarResultadosScielo(xml: string): Base[] {
  if (typeof xml !== 'string' || !/<rss[\s>]/i.test(xml)) throw new Error('SciELO devolvió un feed RSS no reconocido.')
  return [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].flatMap(([, item]) => {
    const titulo = campoXml(item, 'title')
    if (!titulo) return []
    const enlace = campoXml(item, 'link')
    const descripcion = campoXml(item, 'description')
    const fecha = campoXml(item, 'date') || campoXml(item, 'pubDate')
    const anio = fecha.match(/\b(19|20)\d{2}\b/)?.[0] ?? ''
    const autores = campoXml(item, 'creator') || campoXml(item, 'author')
    const revista = campoXml(item, 'source')
    const doi = (item.match(/10\.\d{4,9}\/[\w.()/:;-]+/i)?.[0] ?? '').replace(/[.,;]+$/, '')
    const url = /^https?:\/\//i.test(enlace) ? enlace : (doi ? 'https://doi.org/' + doi : 'https://search.scielo.org/')
    return [{ id: 'SciELO:' + (doi || url || titulo), titulo, autores, anio, revista, doi, pmid: '', resumen: descripcion, url, accesoAbierto: true, fuente: 'SciELO', tipoFuente: 'Registro de la colección SciELO; tipo documental por verificar' }]
  })
}
async function buscarScielo(q: string, n: number): Promise<Base[]> {
  const params = new URLSearchParams({ output: 'rss', site: 'scielo', col: 'org', lang: 'es', q })
  let respuesta: Response
  try {
    respuesta = await fetch('https://search.scielo.org/index.php?' + params.toString(), { headers: { Accept: 'application/rss+xml, application/xml, text/xml' } })
  } catch {
    throw new Error('No se pudo conectar con SciELO. Comprueba tu conexión.')
  }
  if (!respuesta.ok) throw new Error('SciELO respondió HTTP ' + respuesta.status + '.')
  return normalizarResultadosScielo(await respuesta.text()).slice(0, n)
}
function normalizarPubmed(ids: string[], datos: any): Base[] {
  return ids.flatMap(id => {
    const r = datos?.result?.[id]
    if (!r?.title) return []
    const doi = r.articleids?.find((x: any) => x.idtype === 'doi')?.value ?? ''
    return [{ id: `PubMed:${id}`, titulo: String(r.title).replace(/\.$/, ''), autores: (r.authors ?? []).map((a: any) => a.name).filter(Boolean).join('; '), anio: String(r.pubdate ?? '').match(/\d{4}/)?.[0] ?? '', revista: r.fulljournalname ?? r.source ?? '', doi, pmid: id, resumen: '', url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, accesoAbierto: false, fuente: 'PubMed', tipoFuente: (r.pubtype ?? []).join('; ') }]
  })
}
async function buscarPubmed(q: string, n: number): Promise<Base[]> {
  const b = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils'
  const s = await json(`${b}/esearch.fcgi?db=pubmed&term=${encodeURIComponent(q)}&retmode=json&retmax=${n}&sort=relevance`, 'PubMed')
  const ids: string[] = s?.esearchresult?.idlist ?? []
  if (!ids.length) return []
  const d = await json(`${b}/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`, 'PubMed')
  return normalizarPubmed(ids, d)
}
function abstractOpenAlex(indice?: Record<string, number[]>): string {
  if (!indice) return ''
  const p: string[] = []
  Object.entries(indice).forEach(([w, positions]) => positions.forEach(i => { p[i] = w }))
  return p.filter(Boolean).join(' ')
}
function normalizarOpenAlex(datos: any): Base[] {
  return (datos?.results ?? []).flatMap((r: any) => {
    const titulo = r.title ?? r.display_name
    if (!titulo) return []
    const doi = String(r.doi ?? '').replace(/^https?:\/\/(dx\.)?doi\.org\//, '')
    return [{ id: `OpenAlex:${r.id ?? doi ?? titulo}`, titulo, autores: (r.authorships ?? []).map((a: any) => a.author?.display_name).filter(Boolean).join('; '), anio: String(r.publication_year ?? ''), revista: r.primary_location?.source?.display_name ?? '', doi, pmid: r.ids?.pmid ? String(r.ids.pmid).split('/').pop() ?? '' : '', resumen: abstractOpenAlex(r.abstract_inverted_index), url: r.primary_location?.landing_page_url ?? r.doi ?? r.id ?? '', accesoAbierto: Boolean(r.open_access?.is_oa), fuente: 'OpenAlex' }]
  })
}
function limpiarHtml(s: string) { return s.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim() }
function normalizarCrossref(datos: any): Base[] {
  return (datos?.message?.items ?? []).flatMap((r: any) => {
    const titulo = r.title?.[0]
    if (!titulo) return []
    const d = r.published?.['date-parts']?.[0] ?? r.created?.['date-parts']?.[0] ?? []
    return [{ id: `Crossref:${r.DOI ?? titulo}`, titulo, autores: (r.author ?? []).map((a: any) => [a.given,a.family].filter(Boolean).join(' ')).join('; '), anio: String(d[0] ?? ''), revista: r['container-title']?.[0] ?? '', doi: r.DOI ?? '', pmid: '', resumen: r.abstract ? limpiarHtml(r.abstract) : '', url: r.URL ?? (r.DOI ? `https://doi.org/${r.DOI}` : ''), accesoAbierto: false, fuente: 'Crossref' }]
  })
}
function combinar(listas: Base[][], gs: Grupo[], contextoCaso: string, incluirCasos: boolean): ResultadoLiteratura[] {
  const m = new Map<string, Base>()
  for (const r of listas.flat()) {
    const doi = r.doi.toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '')
    const key = doi ? `doi:${doi}` : r.pmid ? `pmid:${r.pmid}` : `title:${r.titulo.toLowerCase().replace(/[^a-z0-9]/g,'')}`
    const old = m.get(key)
    if (!old) m.set(key, r)
    else m.set(key, { ...old, resumen: old.resumen || r.resumen, doi: old.doi || r.doi, pmid: old.pmid || r.pmid, autores: old.autores || r.autores, anio: old.anio || r.anio, revista: old.revista || r.revista, url: old.url || r.url, accesoAbierto: old.accesoAbierto || r.accesoAbierto, tipoFuente: old.tipoFuente || r.tipoFuente, fuente: [...new Set([...old.fuente.split(' · '), ...r.fuente.split(' · ')])].join(' · ') })
  }
  const clasificados = [...m.values()].map(r => clasificar(r, gs, contextoCaso))
  const filtrados = incluirCasos ? clasificados : clasificados.filter(r => !/Reporte de caso|Serie de casos/i.test(r.tipoEstudio))
  const orden = { directa: 0, parcial: 1, contextual: 2, 'por revisar': 3 }
  return filtrados.sort((x, y) => orden[x.relevanciaPregunta] - orden[y.relevanciaPregunta])
}
export async function buscarLiteraturaMultifuente(pregunta: string, limite = 10, contextoCaso = '', categoria = 'general', incluirCasos = false): Promise<ResultadoBusqueda> {
  const estrategia = generarEstrategiaBusqueda(pregunta, categoria, incluirCasos), gs = gruposDe(pregunta), n = Math.min(Math.max(limite,1),20), c = estrategia.consultas
  const tareas = [
    { nombre: 'PubMed', fn: () => buscarPubmed(c[0].consulta,n) },
    { nombre: 'Europe PMC', fn: async () => normalizarResultadosEuropePmc(await json(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(c[1].consulta)}&format=json&pageSize=${n}&resultType=core`,'Europe PMC')) },
    { nombre: 'OpenAlex', fn: async () => normalizarOpenAlex(await json(`https://api.openalex.org/works?search=${encodeURIComponent(c[2].consulta)}&per-page=${n}&sort=relevance_score:desc`,'OpenAlex')) },
    { nombre: 'Crossref', fn: async () => normalizarCrossref(await json(`https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(c[3].consulta)}&rows=${n}`,'Crossref')) },
    { nombre: 'SciELO', fn: () => buscarScielo(c[4].consulta, n) },
  ]
  if (categoria === 'revisiones') {
    tareas.push({
      nombre: 'Cochrane (registros indexados en PubMed)',
      fn: async () => (await buscarPubmed(c[0].consulta + ' AND "Cochrane Database Syst Rev"[ta]', n)).map(r => ({ ...r, fuente: 'Cochrane (PubMed)' })),
    })
  }
  const estados = await Promise.all(tareas.map(async t => {
    try { const registros = await t.fn(); return { nombre: t.nombre, registros, estado: registros.length ? 'completada' as const : 'sin-resultados' as const, detalle: `${registros.length} registro(s)` } }
    catch (e) { return { nombre: t.nombre, registros: [] as Base[], estado: 'error' as const, detalle: e instanceof Error ? e.message : 'Error desconocido' } }
  }))
  return { resultados: combinar(estados.map(x => x.registros),gs,contextoCaso,incluirCasos || /case report|case series|reportes? de casos?|series? de casos?/i.test(pregunta)), estrategia, fuentes: estados.map(({nombre,estado,detalle}) => ({nombre,estado,detalle, ...(nombre === 'SciELO' ? { url: c[4].url } : {})})) }
}
export async function buscarLiteratura(pregunta: string, limite = 10): Promise<ResultadoLiteratura[]> {
  return (await buscarLiteraturaMultifuente(pregunta,limite)).resultados
}
