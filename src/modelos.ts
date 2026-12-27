import type { Patologia } from './db'

export type PasoModelo = { titulo: string; resumen: string; explicacion: string; puntos: string[] }

export type ModeloEducativo = {
  id: string
  titulo: string
  descripcion: string
  sistemaId: string
  componente: 'ciclo-cardiaco' | 'secuencia'
  nivel: 'introductorio' | 'en-desarrollo' | 'revisado'
  estadoRevision: 'pendiente-de-verificar' | 'en-revision' | 'revisado'
  variantes: ('normal' | 'estenosis' | 'insuficiencia')[]
  pasos?: PasoModelo[]
  fuentes: { titulo: string; url: string }[]
}

export const MODELOS_EDUCATIVOS: ModeloEducativo[] = [
  {
    id: 'ciclo-cardiaco',
    titulo: 'Ciclo cardíaco y válvula mitral',
    descripcion: 'Explora las fases del llenado y la eyección ventricular y la función de la válvula mitral.',
    sistemaId: 'cardiovascular',
    componente: 'ciclo-cardiaco',
    nivel: 'introductorio',
    estadoRevision: 'pendiente-de-verificar',
    variantes: ['normal', 'estenosis', 'insuficiencia'],
    fuentes: [
      { titulo: 'NCBI Bookshelf — Physiology, Cardiac Cycle', url: 'https://www.ncbi.nlm.nih.gov/books/NBK459327/' },
      { titulo: 'NCBI Bookshelf — Mitral Stenosis', url: 'https://www.ncbi.nlm.nih.gov/books/NBK430742/' },
      { titulo: 'NCBI Bookshelf — Physiology, Cardiac', url: 'https://www.ncbi.nlm.nih.gov/books/NBK526089/' },
    ],
  },

  {
    id: 'ventilacion-perfusion',
    titulo: 'Ventilación, perfusión e intercambio gaseoso',
    descripcion: 'Sigue el aire hasta los alvéolos y el flujo sanguíneo capilar para comprender el intercambio de gases.',
    sistemaId: 'respiratorio',
    componente: 'secuencia',
    nivel: 'introductorio',
    estadoRevision: 'pendiente-de-verificar',
    variantes: ['normal'],
    pasos: [
      { titulo:'Ventilación', resumen:'Entrada y salida de aire', explicacion:'La ventilación mueve el aire desde el ambiente a través de las vías respiratorias hasta las unidades alveolares y permite renovar el gas alveolar.', puntos:['La zona conductora transporta el aire.','Los alvéolos participan en el intercambio gaseoso.','La ventilación alveolar depende de la frecuencia y profundidad respiratoria.'] },
      { titulo:'Alvéolos', resumen:'Superficie de intercambio', explicacion:'Los alvéolos ofrecen una amplia superficie en contacto estrecho con capilares pulmonares. La barrera alveolocapilar facilita la difusión de oxígeno y dióxido de carbono.', puntos:['La membrana alveolocapilar separa aire y sangre.','El surfactante contribuye a reducir la tensión superficial.','La integridad de la membrana es importante para la difusión.'] },
      { titulo:'Perfusión', resumen:'Flujo sanguíneo pulmonar', explicacion:'La perfusión es el flujo de sangre por los capilares pulmonares. Permite que la sangre entre en contacto con el gas alveolar para intercambiar oxígeno y dióxido de carbono.', puntos:['El ventrículo derecho impulsa sangre hacia los pulmones.','Las arterias pulmonares llevan sangre a los capilares.','Las venas pulmonares devuelven sangre a la aurícula izquierda.'] },
      { titulo:'Intercambio gaseoso', resumen:'Difusión de O₂ y CO₂', explicacion:'Los gases difunden siguiendo gradientes de presión parcial a través de la barrera alveolocapilar: el oxígeno pasa hacia la sangre y el dióxido de carbono hacia el alvéolo.', puntos:['La difusión depende de gradientes y características de la membrana.','El oxígeno se incorpora a la sangre.','El dióxido de carbono se elimina con la espiración.'] },
      { titulo:'Transporte de gases', resumen:'Sangre y tejidos', explicacion:'La mayor parte del oxígeno se transporta unido a hemoglobina. El dióxido de carbono circula principalmente como bicarbonato, además de otras formas.', puntos:['La hemoglobina transporta la mayor parte del oxígeno.','El bicarbonato es una forma principal de transporte de CO₂.','La circulación sistémica distribuye oxígeno a los tejidos.'] },
      { titulo:'Relación ventilación/perfusión', resumen:'Equilibrio regional', explicacion:'La relación entre ventilación y perfusión describe cómo se coordinan el aire que llega a los alvéolos y la sangre que los perfunde. Una distribución desigual puede reducir la eficacia del intercambio gaseoso.', puntos:['Ventilación y perfusión deben estar razonablemente coordinadas.','Existen variaciones regionales fisiológicas.','El desequilibrio V/Q es un mecanismo general de alteración del intercambio.'] },
    ],
    fuentes: [
      { titulo:'NCBI Bookshelf — Physiology, Pulmonary Ventilation and Perfusion', url:'https://www.ncbi.nlm.nih.gov/books/NBK539907/' },
      { titulo:'NCBI Bookshelf — Chapter 5 Respiratory System', url:'https://www.ncbi.nlm.nih.gov/books/NBK594996/' },
    ],
  },
  {
    id: 'funcion-nefrona',
    titulo: 'Nefrona y formación de orina',
    descripcion: 'Explora cómo la filtración, reabsorción y secreción contribuyen a formar orina y mantener la homeostasis.',
    sistemaId: 'renal-urinario',
    componente: 'secuencia',
    nivel: 'introductorio',
    estadoRevision: 'pendiente-de-verificar',
    variantes: ['normal'],
    pasos: [
      { titulo:'Irrigación y nefrona', resumen:'Unidad funcional renal', explicacion:'La sangre llega al riñón por las arterias renales y se distribuye hacia los glomérulos de las nefronas. Cada nefrona integra un corpúsculo renal y un sistema tubular.', puntos:['El glomérulo contiene capilares especializados.','La cápsula glomerular recoge el filtrado.','El túbulo renal modifica el líquido filtrado.'] },
      { titulo:'Filtración glomerular', resumen:'Formación del filtrado', explicacion:'La presión a través de la barrera de filtración permite que agua y solutos pequeños pasen desde los capilares glomerulares al espacio de la cápsula, mientras las células y la mayor parte de las proteínas permanecen en la sangre.', puntos:['La filtración ocurre en el corpúsculo renal.','El filtrado inicial contiene agua y solutos pequeños.','La barrera de filtración limita el paso de células y proteínas.'] },
      { titulo:'Reabsorción tubular', resumen:'Recuperar sustancias útiles', explicacion:'A lo largo del túbulo, agua y solutos necesarios regresan desde el líquido tubular a la sangre. La reabsorción varía según el segmento y las necesidades de regulación del organismo.', puntos:['Se recuperan agua y electrolitos.','También se reabsorben nutrientes filtrados.','Los mecanismos incluyen transporte activo y pasivo.'] },
      { titulo:'Secreción tubular', resumen:'Añadir sustancias al túbulo', explicacion:'Algunas sustancias pasan desde los capilares peritubulares hacia el líquido tubular. La secreción contribuye a eliminar compuestos y a regular el equilibrio ácido-base y de potasio.', puntos:['La secreción complementa la filtración.','Puede participar en la eliminación de fármacos y metabolitos.','Contribuye a la regulación del pH y de ciertos electrolitos.'] },
      { titulo:'Concentración y excreción', resumen:'Ajuste final de la orina', explicacion:'El asa de Henle, el túbulo distal y los conductos colectores participan en el ajuste de la concentración final de la orina según las señales hormonales y el estado de hidratación.', puntos:['El gradiente medular facilita concentrar la orina.','La hormona antidiurética modifica la permeabilidad al agua.','La orina pasa a los cálices, pelvis renal y uréter.'] },
      { titulo:'Funciones homeostáticas', resumen:'Más que eliminar desechos', explicacion:'Los riñones participan en el equilibrio de volumen, electrolitos y ácido-base, y cumplen funciones endocrinas como la liberación de renina y eritropoyetina y la activación de vitamina D.', puntos:['Regulan volumen y composición del líquido extracelular.','Participan en el control de la presión arterial.','Contribuyen a la eritropoyesis y al metabolismo mineral.'] },
    ],
    fuentes: [
      { titulo:'NCBI Bookshelf — Chapter 8 Renal and Urinary System Alterations', url:'https://www.ncbi.nlm.nih.gov/books/NBK613065/' },
      { titulo:'NCBI Bookshelf — Physiology of the Urinary System', url:'https://www.ncbi.nlm.nih.gov/books/NBK607447/' },
    ],
  },
  {
    id: 'digestion-absorcion',
    titulo: 'Digestión y absorción de nutrientes',
    descripcion: 'Recorre el tubo digestivo y los órganos accesorios para comprender la digestión y absorción.',
    sistemaId: 'digestivo',
    componente: 'secuencia',
    nivel: 'introductorio',
    estadoRevision: 'pendiente-de-verificar',
    variantes: ['normal'],
    pasos: [
      { titulo:'Ingestión y propulsión', resumen:'Entrada y desplazamiento', explicacion:'El alimento ingresa por la cavidad oral, se mastica y se deglute. Los movimientos del tubo digestivo lo desplazan a través del esófago y los distintos segmentos intestinales.', puntos:['La masticación inicia la digestión mecánica.','La deglución coordina el paso al esófago.','El peristaltismo contribuye al desplazamiento.'] },
      { titulo:'Digestión mecánica', resumen:'Fragmentación del alimento', explicacion:'La digestión mecánica reduce el tamaño de las partículas y las mezcla con secreciones digestivas, facilitando la acción de enzimas.', puntos:['Masticación en la boca.','Mezcla y trituración en el estómago.','Segmentación y mezcla en el intestino delgado.'] },
      { titulo:'Digestión química', resumen:'Enzimas y secreciones', explicacion:'Enzimas digestivas descomponen macronutrientes en moléculas más pequeñas. La saliva, el jugo gástrico, las secreciones pancreáticas y la bilis contribuyen en distintos momentos.', puntos:['La amilasa salival inicia la digestión de almidones.','Las enzimas gástricas y pancreáticas actúan sobre distintos nutrientes.','La bilis facilita la emulsificación de grasas.'] },
      { titulo:'Intestino delgado', resumen:'Principal sitio de absorción', explicacion:'La mucosa intestinal, con pliegues, vellosidades y microvellosidades, aumenta la superficie disponible para absorber nutrientes y transportarlos hacia sangre o linfa.', puntos:['Los monosacáridos y aminoácidos pasan principalmente a la circulación portal.','Los lípidos de cadena larga se empaquetan en quilomicrones y acceden a la linfa.','La absorción depende de transportadores y gradientes.'] },
      { titulo:'Órganos accesorios', resumen:'Hígado, vesícula y páncreas', explicacion:'El páncreas aporta enzimas y bicarbonato; el hígado produce bilis y procesa nutrientes; la vesícula almacena y libera bilis al intestino.', puntos:['Las secreciones pancreáticas ayudan a digerir macronutrientes.','El bicarbonato contribuye a neutralizar el contenido ácido.','La bilis facilita la digestión y absorción de lípidos.'] },
      { titulo:'Colon y eliminación', resumen:'Agua, microbiota y heces', explicacion:'El intestino grueso absorbe agua y electrolitos, alberga microbiota y participa en la formación y eliminación de las heces.', puntos:['Se recupera agua y electrolitos.','La microbiota metaboliza componentes no digeridos.','El recto y el canal anal participan en la defecación.'] },
    ],
    fuentes: [
      { titulo:'NCBI Bookshelf — Physiology, Digestion', url:'https://www.ncbi.nlm.nih.gov/books/NBK544242/' },
      { titulo:'NCBI Bookshelf — Physiology, Nutrient Absorption', url:'https://www.ncbi.nlm.nih.gov/books/NBK597379/' },
    ],
  },
  {
    id: 'respuesta-inmunitaria',
    titulo: 'Respuesta inmunitaria innata y adaptativa',
    descripcion: 'Explora cómo las barreras, la inmunidad innata y la respuesta adaptativa cooperan frente a amenazas.',
    sistemaId: 'inmunologico-reumatologico',
    componente: 'secuencia',
    nivel: 'introductorio',
    estadoRevision: 'pendiente-de-verificar',
    variantes: ['normal'],
    pasos: [
      { titulo:'Barreras y protección', resumen:'Primera línea de defensa', explicacion:'La piel, las mucosas y sus secreciones constituyen barreras físicas y químicas que limitan la entrada y establecimiento de agentes potencialmente dañinos.', puntos:['La integridad cutánea es una barrera esencial.','Las mucosas y el moco dificultan la entrada de agentes.','La microbiota normal contribuye a la protección.'] },
      { titulo:'Reconocimiento innato', resumen:'Respuesta rápida', explicacion:'La inmunidad innata reconoce patrones compartidos por microorganismos o señales de daño mediante receptores de reconocimiento, activando respuestas rápidas.', puntos:['Actúa sin requerir exposición previa específica.','Participan células y mediadores solubles.','Puede iniciar inflamación local.'] },
      { titulo:'Inflamación y eliminación', resumen:'Contener y retirar la amenaza', explicacion:'La inflamación modifica el flujo vascular y facilita el reclutamiento de leucocitos. Neutrófilos y macrófagos pueden fagocitar microorganismos y restos celulares.', puntos:['La vasodilatación y permeabilidad vascular facilitan la respuesta local.','La fagocitosis incorpora y destruye partículas.','El complemento puede opsonizar y contribuir a la eliminación.'] },
      { titulo:'Presentación de antígenos', resumen:'Conectar innata y adaptativa', explicacion:'Células presentadoras de antígeno procesan material y muestran péptidos a linfocitos T, facilitando la activación de respuestas adaptativas específicas.', puntos:['Las células dendríticas son presentadoras importantes.','La presentación ocurre mediante moléculas MHC.','La activación requiere señales adicionales y regulación.'] },
      { titulo:'Respuesta adaptativa', resumen:'Especificidad y expansión', explicacion:'Los linfocitos B pueden diferenciarse en células productoras de anticuerpos; los linfocitos T participan en coordinación y respuestas celulares frente a células infectadas o alteradas.', puntos:['La respuesta humoral se relaciona con anticuerpos.','La respuesta celular depende de subpoblaciones de linfocitos T.','La activación y expansión son específicas del antígeno.'] },
      { titulo:'Memoria y regulación', resumen:'Respuesta futura y tolerancia', explicacion:'Tras la respuesta, algunas células persisten como memoria inmunológica. Mecanismos reguladores ayudan a limitar el daño y mantener tolerancia frente a componentes propios.', puntos:['La memoria puede acelerar respuestas posteriores.','La regulación limita inflamación excesiva.','La tolerancia contribuye a evitar respuestas contra lo propio.'] },
    ],
    fuentes: [
      { titulo:'NCBI Bookshelf — Physiology, Immune Response', url:'https://www.ncbi.nlm.nih.gov/books/NBK539801/' },
      { titulo:'NCBI Bookshelf — In brief: The innate and adaptive immune systems', url:'https://www.ncbi.nlm.nih.gov/books/NBK279396/' },
    ],
  },
 ]

export function modelosVinculados(patologia: Patologia, ids: string[]) {
  return MODELOS_EDUCATIVOS.filter(modelo =>
    ids.includes(modelo.id) && modelo.sistemaId === patologia.sistemaId,
  )
}
