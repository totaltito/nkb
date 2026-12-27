export type ResultadoLiteratura = {
  id: string; titulo: string; autores: string; anio: string; revista: string; doi: string; pmid: string
  resumen: string; url: string; accesoAbierto: boolean; fuente: string; tipoEstudio: string
  relevanciaPregunta: 'directa' | 'parcial' | 'contextual' | 'por revisar'; relevanciaCaso: 'alta' | 'moderada' | 'por revisar'; notaClasificacion: string
}
export type ConsultaFuente = { fuente: string; consulta: string; descripcion: string }
export type EstrategiaBusqueda = { pregunta: string; conceptos: string[][]; consultas: ConsultaFuente[]; fecha: string; advertencias: string[] }
export type ResultadoBusqueda = { resultados: ResultadoLiteratura[]; estrategia: EstrategiaBusqueda; fuentes: { nombre: string; estado: 'completada' | 'sin-resultados' | 'error'; detalle: string }[] }
type Base = Omit<ResultadoLiteratura, 'tipoEstudio' | 'relevanciaPregunta' | 'relevanciaCaso' | 'notaClasificacion'>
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
export function generarEstrategiaBusqueda(pregunta: string): EstrategiaBusqueda {
  const p = pregunta.trim()
  if (p.length < 3) throw new Error('La pregunta es demasiado breve para construir una búsqueda.')
  const gs = gruposDe(p)
  const pm = gs.map(g => `(${[...(g.mesh ?? []).map(m => `"${m}"[Mesh]`), ...g.terminos.map(t => `"${safe(t)}"[tiab]`)].join(' OR ')})`).join(' AND ')
  const ep = gs.map(g => `TITLE_ABS:(${g.terminos.map(t => `"${safe(t)}"`).join(' OR ')})`).join(' AND ')
  return {
    pregunta: p, conceptos: gs.map(g => g.terminos),
    consultas: [
      { fuente: 'PubMed', consulta: pm, descripcion: 'MeSH cuando hay un descriptor reconocido y términos libres en título/resumen [tiab].' },
      { fuente: 'Europe PMC', consulta: ep, descripcion: 'Términos libres en título y resumen (TITLE_ABS), agrupados con OR y AND.' },
      { fuente: 'OpenAlex', consulta: gs.flatMap(g => g.terminos).slice(0, 6).join(' '), descripcion: 'Búsqueda por relevancia; no se fuerza sintaxis MeSH.' },
      { fuente: 'Crossref', consulta: p, descripcion: 'Consulta bibliográfica original para complementar y verificar metadatos.' },
    ],
    fecha: new Date().toISOString(),
    advertencias: ['La estrategia se genera mediante reglas y vocabulario conocido; revisa los términos antes de considerarla exhaustiva.', 'No se aplican exclusiones NOT automáticamente para evitar perder estudios pertinentes.', 'La calidad metodológica no puede determinarse de forma fiable solo con metadatos; requiere evaluación del diseño y, según el caso, del texto completo.'],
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
  if (/practice guideline|clinical guideline/.test(t)) return 'Guía clínica (preliminar)'
  return 'No identificado en los metadatos'
}
function clasificar(r: Base, gs: Grupo[], contextoCaso: string): ResultadoLiteratura {
  const t = `${r.titulo} ${r.resumen}`.toLowerCase()
  const gruposCoincidentes = gs.filter(g => g.terminos.some(x => t.includes(x.toLowerCase()))).length
  const relevanciaPregunta: ResultadoLiteratura['relevanciaPregunta'] = gruposCoincidentes === gs.length ? 'directa' : gruposCoincidentes > 0 ? 'parcial' : 'por revisar'
  const gruposCaso = gruposDe(contextoCaso)
  const gruposCasoCoincidentes = gruposCaso.filter(g => g.terminos.some(x => t.includes(x.toLowerCase()))).length
  const esGrupoGenerico = gruposCaso.length === 1 && gruposCaso[0].etiqueta === 'Términos de la pregunta'
  const minimoAlta = esGrupoGenerico ? 2 : Math.min(2, gruposCaso.length)
  const relevanciaCaso: ResultadoLiteratura['relevanciaCaso'] = gruposCasoCoincidentes >= minimoAlta ? 'alta' : gruposCasoCoincidentes > 0 ? 'moderada' : 'por revisar'
  return { ...r, tipoEstudio: inferirTipo(t), relevanciaPregunta, relevanciaCaso, notaClasificacion: 'Evaluación automática preliminar basada en título y resumen disponible. Calidad metodológica pendiente de revisión humana.' }
}
type Epmc = { id?: string; source?: string; title?: string; authorString?: string; firstPublicationDate?: string; journalTitle?: string; doi?: string; pmid?: string; abstractText?: string; isOpenAccess?: string; fullTextUrlList?: { fullTextUrl?: { url?: string }[] } }
export function normalizarResultadosEuropePmc(datos: unknown): Base[] {
  if (!datos || typeof datos !== 'object' || !Array.isArray((datos as any).resultList?.result)) throw new Error('La fuente respondió con un formato que no se pudo reconocer.')
  return ((datos as any).resultList.result as Epmc[]).flatMap(r => {
    const titulo = r.title?.trim()
    if (!titulo) return []
    const doi = r.doi?.trim() ?? '', pmid = r.pmid?.trim() ?? ''
    const url = r.fullTextUrlList?.fullTextUrl?.find(x => x.url)?.url || (pmid ? `https://europepmc.org/article/MED/${encodeURIComponent(pmid)}` : doi ? `https://doi.org/${encodeURIComponent(doi)}` : '')
    return [{ id: `${r.source ?? 'EuropePMC'}:${r.id ?? pmid ?? doi ?? titulo}`, titulo, autores: r.authorString?.trim() ?? '', anio: r.firstPublicationDate?.slice(0,4) ?? '', revista: r.journalTitle?.trim() ?? '', doi, pmid, resumen: r.abstractText?.trim() ?? '', url, accesoAbierto: r.isOpenAccess === 'Y', fuente: 'Europe PMC' }]
  })
}
async function json(url: string, fuente: string): Promise<any> {
  let r: Response
  try { r = await fetch(url, { headers: { Accept: 'application/json' } }) } catch { throw new Error(`No se pudo conectar con ${fuente}. Comprueba tu conexión.`) }
  if (!r.ok) throw new Error(`${fuente} respondió HTTP ${r.status}.`)
  try { return await r.json() } catch { throw new Error(`${fuente} devolvió datos ilegibles.`) }
}
function normalizarPubmed(ids: string[], datos: any): Base[] {
  return ids.flatMap(id => {
    const r = datos?.result?.[id]
    if (!r?.title) return []
    const doi = r.articleids?.find((x: any) => x.idtype === 'doi')?.value ?? ''
    return [{ id: `PubMed:${id}`, titulo: String(r.title).replace(/\.$/, ''), autores: (r.authors ?? []).map((a: any) => a.name).filter(Boolean).join('; '), anio: String(r.pubdate ?? '').match(/\d{4}/)?.[0] ?? '', revista: r.fulljournalname ?? r.source ?? '', doi, pmid: id, resumen: '', url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, accesoAbierto: false, fuente: 'PubMed' }]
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
function combinar(listas: Base[][], gs: Grupo[], contextoCaso: string): ResultadoLiteratura[] {
  const m = new Map<string, Base>()
  for (const r of listas.flat()) {
    const doi = r.doi.toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '')
    const key = doi ? `doi:${doi}` : r.pmid ? `pmid:${r.pmid}` : `title:${r.titulo.toLowerCase().replace(/[^a-z0-9]/g,'')}`
    const old = m.get(key)
    if (!old) m.set(key, r)
    else m.set(key, { ...old, resumen: old.resumen || r.resumen, doi: old.doi || r.doi, pmid: old.pmid || r.pmid, autores: old.autores || r.autores, anio: old.anio || r.anio, revista: old.revista || r.revista, url: old.url || r.url, accesoAbierto: old.accesoAbierto || r.accesoAbierto, fuente: [...new Set([...old.fuente.split(' · '), ...r.fuente.split(' · ')])].join(' · ') })
  }
  return [...m.values()].map(r => clasificar(r, gs, contextoCaso))
}
export async function buscarLiteraturaMultifuente(pregunta: string, limite = 10, contextoCaso = ''): Promise<ResultadoBusqueda> {
  const estrategia = generarEstrategiaBusqueda(pregunta), gs = gruposDe(pregunta), n = Math.min(Math.max(limite,1),20), c = estrategia.consultas
  const tareas = [
    { nombre: 'PubMed', fn: () => buscarPubmed(c[0].consulta,n) },
    { nombre: 'Europe PMC', fn: async () => normalizarResultadosEuropePmc(await json(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(c[1].consulta)}&format=json&pageSize=${n}&resultType=core`,'Europe PMC')) },
    { nombre: 'OpenAlex', fn: async () => normalizarOpenAlex(await json(`https://api.openalex.org/works?search=${encodeURIComponent(c[2].consulta)}&per-page=${n}&sort=relevance_score:desc`,'OpenAlex')) },
    { nombre: 'Crossref', fn: async () => normalizarCrossref(await json(`https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(c[3].consulta)}&rows=${n}`,'Crossref')) },
  ]
  const estados = await Promise.all(tareas.map(async t => {
    try { const registros = await t.fn(); return { nombre: t.nombre, registros, estado: registros.length ? 'completada' as const : 'sin-resultados' as const, detalle: `${registros.length} registro(s)` } }
    catch (e) { return { nombre: t.nombre, registros: [] as Base[], estado: 'error' as const, detalle: e instanceof Error ? e.message : 'Error desconocido' } }
  }))
  return { resultados: combinar(estados.map(x => x.registros),gs,contextoCaso), estrategia, fuentes: estados.map(({nombre,estado,detalle}) => ({nombre,estado,detalle})) }
}
export async function buscarLiteratura(pregunta: string, limite = 10): Promise<ResultadoLiteratura[]> {
  return (await buscarLiteraturaMultifuente(pregunta,limite)).resultados
}
