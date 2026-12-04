# Indicadores del Banco Central de Chile

Base del MVP definido en [STACK.md](STACK.md): Node.js 24, TypeScript, Next.js con App Router, React y Apache ECharts.

## Desarrollo local

1. Usar Node.js 24 (ver `.nvmrc`).
2. Instalar las dependencias con `npm ci`.
3. Copiar `.env.example` a `.env.local` si no existe y completar `BCCH_API_TOKEN`.
4. Ejecutar `npm run dev` y abrir <http://localhost:3000>.

En PowerShell, si la política de scripts bloquea `npm`, usar `npm.cmd` (por ejemplo, `npm.cmd run dev`).

## Comprobaciones

- `npm run lint`: revisar el código con ESLint.
- `npm run typecheck`: generar los tipos de rutas y comprobar TypeScript.
- `npm run build`: compilar para producción.
- `npm start`: servir la compilación de producción.

Las versiones exactas están en `package.json` y el árbol de dependencias en `package-lock.json`.

Se usa TypeScript 6 por compatibilidad con el analizador de ESLint. La auditoría del 11-11-2026 detectó siete avisos moderados relacionados con una dependencia transitiva de desarrollo (`minimatch`, a través de `typescript-eslint`). `npm audit fix` no los resolvió y la última versión estable del analizador seguía afectada. Reevaluar cuando se publique una corrección compatible.

## Estructura y alcance

- `src/app/`: página inicial, layout y estilos globales.
- Alias `@/*`: apunta a `src/*`.
- ECharts está instalado para los futuros gráficos con importaciones por módulos y componentes de cliente. Su inicialización, ajuste de tamaño y liberación se implementarán con el dashboard.
- `server-only` está disponible para proteger los futuros módulos de acceso a la API: importar `"server-only"` al inicio de esos módulos.

Las credenciales se mantienen en `.env.local`, excluido del control de versiones. No usar el prefijo `NEXT_PUBLIC_` ni enviar el token al navegador. La integración con el Banco Central, los dashboards y la exportación a Excel corresponden a historias posteriores. ExcelJS se incorporará al implementar la descarga, según `STACK.md`.

## Alojamiento previsto

El proyecto usa el despliegue estándar de Next.js en Vercel, con Node.js 24 y `BCCH_API_TOKEN` como variable de entorno del servidor. El alojamiento elegido es Vercel Hobby.

## Diagnóstico de consultas en producción

Configurar `BCCH_API_TOKEN` en Vercel para **Production** y volver a desplegar la rama `main` para aplicar cambios en la variable. No publicar `.env.local` ni usar `NEXT_PUBLIC_` para la clave.

Si los indicadores devuelven 502, abrir **Logs**, repetir la consulta y buscar `[bcch]`. Cada consulta al proveedor registra `indicator`, `tokenConfigured`, `status` (HTTP), `contentType` normalizado, `providerCode` (el número `Codigo`, si existe) y `stage`:

- `success`: consulta y lectura correctas.
- `connection`: no se obtuvo respuesta del proveedor.
- `json`: no se pudo leer la respuesta como JSON.
- `provider`: HTTP no exitoso o código de error del Banco Central, incluso con HTTP 200.
- `structure`: JSON con estructura inesperada o sin los datos requeridos.

Los registros no incluyen el token, la URL completa, el cuerpo ni los mensajes originales de las excepciones. `tokenConfigured: true` confirma únicamente que existe un valor no vacío; no confirma que la clave sea válida. Los mensajes públicos de error permanecen iguales.

Cuando `providerCode` es `-5`, el registro incluye temporalmente `tokenDiagnostics`: `length`, `sha256`, `hasOuterWhitespace`, `hasBoundaryQuotes` y `hasLineBreak`. Estos campos describen el valor exacto del parámetro `token` enviado al proveedor, sin recortarlo ni corregirlo. No se añaden a consultas exitosas ni a otros errores y no se devuelven al navegador.

Para comparar con el entorno local, ejecutar desde la raíz del proyecto con `.env.local` disponible:

```sh
npm run diagnose:token
```

El comando carga la configuración de producción de Next.js (las variables del proceso tienen prioridad sobre `.env.local`) y calcula los mismos metadatos sin hacer una consulta ni mostrar la clave. Si las huellas difieren, revisar la configuración que produce esa diferencia. Si coinciden, repetir la misma consulta en ambos entornos en ese momento; si solo falla en Vercel, aportar a soporte del Banco Central el código, horario y entorno, sin credenciales. Retirar este diagnóstico temporal cuando se resuelva el problema.
