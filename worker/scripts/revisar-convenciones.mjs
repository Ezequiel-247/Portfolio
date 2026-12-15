// Revisa que el código del Worker cumpla las convenciones del proyecto:
//   1. Cada función tiene un solo `return`.
//   2. Las condiciones de `if` y ternarios tienen nombre: una variable, una llamada,
//      una propiedad, o la negación de alguna de ellas (nada de comparaciones inline).
//   3. Cada función declarada y cada método tiene su contrato (comentario con "Propósito:").
// Las funciones flecha usadas como callback no necesitan contrato.
// Uso: npm run revisar (sale con código 1 si encuentra problemas).
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';

const CARPETA_WORKER = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CARPETAS_A_REVISAR = ['src', 'scripts', 'test'];
const TIPOS_FUNCION = ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'];
const TIPOS_CONDICION = ['IfStatement', 'ConditionalExpression'];
const TIPOS_CONDICION_CON_NOMBRE = ['Identifier', 'CallExpression', 'MemberExpression', 'AwaitExpression', 'ChainExpression'];
const TIPOS_METODO = ['Property', 'MethodDefinition'];

/**
 * Propósito: saber si un valor es un nodo del árbol sintáctico.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: true si es un objeto con `type` de texto.
 * Subtarea reutilizada en: obtenerHijos.
 */
export function esNodo(valor) {
    const nodo = valor !== null && typeof valor === 'object' && typeof valor.type === 'string';
    return nodo;
}

/**
 * Propósito: saber si un nodo es una función de cualquier tipo.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo a revisar.
 * Retorna: true si es una declaración, expresión o flecha de función.
 * Subtarea reutilizada en: contarReturnsPropios, tieneVariosReturns y faltaContrato.
 */
export function esFuncion(nodo) {
    const funcion = TIPOS_FUNCION.includes(nodo.type);
    return funcion;
}

/**
 * Propósito: saber si un nodo es un `if` o un ternario.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo a revisar.
 * Retorna: true si tiene una condición (`test`).
 * Subtarea reutilizada en: tieneCondicionSinNombre.
 */
export function tieneCondicion(nodo) {
    const conCondicion = TIPOS_CONDICION.includes(nodo.type);
    return conCondicion;
}

/**
 * Propósito: saber si una expresión de negación (`!`) niega algo con nombre.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: expresión a revisar.
 * Retorna: true si es `!algo` y `algo` es una condición con nombre.
 * Subtarea reutilizada en: esCondicionConNombre.
 */
export function esNegacionConNombre(nodo) {
    const negacion = nodo.type === 'UnaryExpression' && nodo.operator === '!' && esCondicionConNombre(nodo.argument);
    return negacion;
}

/**
 * Propósito: saber si una condición se lee por su nombre.
 * Precondiciones: `nodo` es la expresión `test` de un if o ternario.
 * Parámetros:
 *   - nodo: expresión a revisar.
 * Retorna: true si es una variable, una llamada, una propiedad, un await o la negación de alguno.
 * Subtarea reutilizada en: esNegacionConNombre y tieneCondicionSinNombre.
 */
export function esCondicionConNombre(nodo) {
    const conNombre = TIPOS_CONDICION_CON_NOMBRE.includes(nodo.type) || esNegacionConNombre(nodo);
    return conNombre;
}

/**
 * Propósito: obtener los nodos hijos de un nodo.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo padre.
 * Retorna: arreglo con los hijos, en el orden del código.
 * Subtarea reutilizada en: recorrer.
 */
export function obtenerHijos(nodo) {
    const hijos = Object.entries(nodo)
        .filter(([clave]) => clave !== 'loc' && clave !== 'range')
        .flatMap(([, valor]) => (Array.isArray(valor) ? valor : [valor]))
        .filter(esNodo);
    return hijos;
}

/**
 * Propósito: recorrer el árbol en profundidad llamando a `visitar` en cada nodo.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo desde donde empezar.
 *   - visitar: función (nodo, padre) que se llama en cada nodo.
 *   - debeEntrar: función (nodo) que dice si se recorren los hijos de un nodo.
 *   - padre: nodo padre (null en la raíz).
 * Retorna: nada (undefined).
 * Subtarea reutilizada en: contarReturnsPropios y revisarCodigo.
 */
export function recorrer(nodo, visitar, debeEntrar, padre = null) {
    visitar(nodo, padre);
    if (debeEntrar(nodo)) {
        for (const hijo of obtenerHijos(nodo)) recorrer(hijo, visitar, debeEntrar, nodo);
    }
}

/**
 * Propósito: saber si un nodo es una sentencia `return`.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo a revisar.
 * Retorna: true si es un ReturnStatement.
 * Subtarea reutilizada en: contarReturnsPropios.
 */
export function esReturn(nodo) {
    const deRetorno = nodo.type === 'ReturnStatement';
    return deRetorno;
}

/**
 * Propósito: contar los `return` de una función, sin contar los de funciones internas.
 * Precondiciones: `funcion` es un nodo de función.
 * Parámetros:
 *   - funcion: nodo de la función.
 * Retorna: cantidad de `return` propios.
 * Subtarea reutilizada en: tieneVariosReturns.
 */
export function contarReturnsPropios(funcion) {
    let cantidad = 0;
    recorrer(
        funcion.body,
        (nodo) => { if (esReturn(nodo)) cantidad += 1; },
        (nodo) => !esFuncion(nodo),
    );
    return cantidad;
}

/**
 * Propósito: saber si una función es un método de un objeto o una clase.
 * Precondiciones: `nodo` es un nodo de función.
 * Parámetros:
 *   - nodo: la función.
 *   - padre: su nodo padre.
 * Retorna: true si es el valor de una propiedad con sintaxis de método (`fetch() {}`).
 * Subtarea reutilizada en: necesitaContrato y obtenerNodoDocumentado.
 */
export function esMetodo(nodo, padre) {
    const metodo = nodo.type === 'FunctionExpression'
        && TIPOS_METODO.includes(padre?.type)
        && (padre.type === 'MethodDefinition' || padre.method === true);
    return metodo;
}

/**
 * Propósito: saber si una función debe tener contrato.
 * Precondiciones: `nodo` es un nodo de función.
 * Parámetros:
 *   - nodo: la función.
 *   - padre: su nodo padre.
 * Retorna: true si es una función declarada o un método (las flechas y callbacks no lo necesitan).
 * Subtarea reutilizada en: faltaContrato.
 */
export function necesitaContrato(nodo, padre) {
    const necesita = nodo.type === 'FunctionDeclaration' || esMetodo(nodo, padre);
    return necesita;
}

/**
 * Propósito: obtener el nodo que lleva el comentario de una función.
 * Precondiciones: la función necesita contrato.
 * Parámetros:
 *   - nodo: la función.
 *   - padre: su nodo padre.
 * Retorna: el `export` que la contiene, la propiedad del método, o la función misma.
 * Subtarea reutilizada en: tieneContrato.
 */
export function obtenerNodoDocumentado(nodo, padre) {
    const exportada = padre?.type === 'ExportNamedDeclaration' || esMetodo(nodo, padre);
    const documentado = exportada ? padre : nodo;
    return documentado;
}

/**
 * Propósito: saber si un comentario es el contrato que está justo antes de un nodo.
 * Precondiciones: el código y las posiciones (`range`) corresponden al mismo archivo.
 * Parámetros:
 *   - comentario: comentario del archivo.
 *   - nodo: nodo documentado.
 *   - codigo: el texto del archivo.
 * Retorna: true si es un comentario de bloque con "Propósito:" y entre él y el nodo solo hay espacios.
 * Subtarea reutilizada en: tieneContrato.
 */
export function esContratoDe(comentario, nodo, codigo) {
    const contrato = comentario.type === 'Block'
        && comentario.value.includes('Propósito:')
        && comentario.range[1] <= nodo.range[0]
        && codigo.slice(comentario.range[1], nodo.range[0]).trim() === '';
    return contrato;
}

/**
 * Propósito: saber si una función tiene su contrato.
 * Precondiciones: la función necesita contrato.
 * Parámetros:
 *   - nodo: la función.
 *   - padre: su nodo padre.
 *   - comentarios: comentarios del archivo.
 *   - codigo: el texto del archivo.
 * Retorna: true si hay un contrato justo antes.
 * Subtarea reutilizada en: faltaContrato.
 */
export function tieneContrato(nodo, padre, comentarios, codigo) {
    const documentado = obtenerNodoDocumentado(nodo, padre);
    const conContrato = comentarios.some((comentario) => esContratoDe(comentario, documentado, codigo));
    return conContrato;
}

/**
 * Propósito: saber si un nodo es una función con más de un `return`.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo a revisar.
 * Retorna: true si es una función y tiene 2 o más `return` propios.
 * Subtarea reutilizada en: revisarCodigo.
 */
export function tieneVariosReturns(nodo) {
    const varios = esFuncion(nodo) && contarReturnsPropios(nodo) > 1;
    return varios;
}

/**
 * Propósito: saber si un nodo es un `if` o ternario con una condición sin nombre.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo a revisar.
 * Retorna: true si tiene condición y no se lee por su nombre.
 * Subtarea reutilizada en: revisarCodigo.
 */
export function tieneCondicionSinNombre(nodo) {
    const sinNombre = tieneCondicion(nodo) && !esCondicionConNombre(nodo.test);
    return sinNombre;
}

/**
 * Propósito: saber si a una función le falta su contrato.
 * Precondiciones: `nodo` es un nodo del árbol.
 * Parámetros:
 *   - nodo: nodo a revisar.
 *   - padre: su nodo padre.
 *   - comentarios: comentarios del archivo.
 *   - codigo: el texto del archivo.
 * Retorna: true si es una función que necesita contrato y no lo tiene.
 * Subtarea reutilizada en: revisarCodigo.
 */
export function faltaContrato(nodo, padre, comentarios, codigo) {
    const falta = esFuncion(nodo) && necesitaContrato(nodo, padre) && !tieneContrato(nodo, padre, comentarios, codigo);
    return falta;
}

/**
 * Propósito: saber si la revisión encontró problemas.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - cantidad: cantidad de problemas encontrados.
 * Retorna: true si hay al menos uno.
 * Subtarea reutilizada en: revisarArchivos.
 */
export function hayProblemas(cantidad) {
    const hay = cantidad > 0;
    return hay;
}

/**
 * Propósito: revisar el código de un archivo.
 * Precondiciones: `codigo` es JavaScript válido con módulos ES.
 * Parámetros:
 *   - codigo: el texto del archivo.
 * Retorna: arreglo de { linea, problema } (vacío si cumple todo).
 * Subtarea reutilizada en: revisarArchivos y en los tests de este script.
 */
export function revisarCodigo(codigo) {
    const arbol = espree.parse(codigo, {
        ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true, comment: true,
    });
    const problemas = [];
    const agregar = (nodo, problema) => problemas.push({ linea: nodo.loc.start.line, problema });
    recorrer(arbol, (nodo, padre) => {
        if (tieneVariosReturns(nodo)) {
            agregar(nodo, `la función tiene ${contarReturnsPropios(nodo)} return`);
        }
        if (tieneCondicionSinNombre(nodo)) {
            agregar(nodo, 'la condición no tiene nombre (extraela a una función predicado)');
        }
        if (faltaContrato(nodo, padre, arbol.comments, codigo)) {
            agregar(nodo, 'la función no tiene contrato (comentario con "Propósito:")');
        }
    }, () => true);
    return problemas;
}

/**
 * Propósito: saber si un archivo es JavaScript que hay que revisar.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - ruta: ruta del archivo.
 * Retorna: true si termina en .js o .mjs.
 * Subtarea reutilizada en: listarArchivos.
 */
export function esArchivoJavaScript(ruta) {
    const javascript = /\.m?js$/.test(ruta);
    return javascript;
}

/**
 * Propósito: listar los archivos JavaScript de las carpetas del Worker.
 * Precondiciones: las carpetas existen.
 * Parámetros: ninguno.
 * Retorna: Promise con las rutas absolutas.
 * Subtarea reutilizada en: revisarArchivos.
 */
export async function listarArchivos() {
    const listas = await Promise.all(CARPETAS_A_REVISAR.map(async (carpeta) => {
        const ruta = join(CARPETA_WORKER, carpeta);
        const entradas = await readdir(ruta, { recursive: true });
        return entradas.filter(esArchivoJavaScript).map((entrada) => join(ruta, entrada));
    }));
    const archivos = listas.flat();
    return archivos;
}

/**
 * Propósito: revisar todos los archivos del Worker e informar los problemas.
 * Precondiciones: se ejecuta desde Node.
 * Parámetros: ninguno.
 * Retorna: Promise con el código de salida (0 si cumple todo, 1 si hay problemas).
 */
export async function revisarArchivos() {
    const archivos = await listarArchivos();
    let cantidadProblemas = 0;
    for (const archivo of archivos) {
        const problemas = revisarCodigo(await readFile(archivo, 'utf-8'));
        for (const { linea, problema } of problemas) {
            console.log(`${relative(CARPETA_WORKER, archivo)}:${linea}  ${problema}`);
        }
        cantidadProblemas += problemas.length;
    }
    console.log(`Archivos revisados: ${archivos.length}. Problemas: ${cantidadProblemas}.`);
    const codigoSalida = hayProblemas(cantidadProblemas) ? 1 : 0;
    return codigoSalida;
}

/**
 * Propósito: saber si este archivo se ejecutó directamente (y no se importó desde un test).
 * Precondiciones: ninguna.
 * Parámetros: ninguno.
 * Retorna: true si es el script principal del proceso.
 * Subtarea reutilizada en: el arranque de este script.
 */
export function esScriptPrincipal() {
    const principal = resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url);
    return principal;
}

if (esScriptPrincipal()) process.exitCode = await revisarArchivos();
