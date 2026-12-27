const iteraciones = 180000
const codificador = new TextEncoder()

function hexadecimal(datos: Uint8Array) {
  return Array.from(datos, b=>b.toString(16).padStart(2,'0')).join('')
}
function desdeHexadecimal(valor: string) {
  if(!/^[0-9a-f]+$/i.test(valor)||valor.length%2)return new Uint8Array()
  return new Uint8Array(valor.match(/.{2}/g)?.map(x=>parseInt(x,16))??[])
}
async function derivar(pin: string, sal: Uint8Array) {
  const material=await crypto.subtle.importKey('raw',codificador.encode(pin),'PBKDF2',false,['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:sal,iterations:iteraciones,hash:'SHA-256'},material,256))
}

export async function crearVerificadorPin(pin: string) {
  if(!/^\d{6}$/.test(pin))throw new Error('El PIN debe tener exactamente 6 dígitos.')
  const sal=crypto.getRandomValues(new Uint8Array(16))
  const hash=await derivar(pin,sal)
  return JSON.stringify({sal:hexadecimal(sal),hash:hexadecimal(hash),iteraciones})
}

export async function verificarPin(pin: string, almacenado: string) {
  try{
    const datos=JSON.parse(almacenado) as {sal:string;hash:string;iteraciones:number}
    const sal=desdeHexadecimal(datos.sal),esperado=desdeHexadecimal(datos.hash)
    if(sal.length!==16||esperado.length!==32||datos.iteraciones!==iteraciones)return false
    const obtenido=await derivar(pin,sal)
    let diferencia=0
    for(let i=0;i<esperado.length;i++)diferencia|=esperado[i]^obtenido[i]
    return diferencia===0
  }catch{return false}
}
