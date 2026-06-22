# Frontend - Sistema de Inventario

Aplicación web construida con Angular para administrar categorías, productos, pedidos, usuarios, dashboard y reportes del Sistema de Inventario.

## Tecnologías principales

- Angular 20.3.0
- Angular Material 20.2.14
- Angular CDK 20.2.14
- RxJS 7.8.0
- TypeScript 5.9.2
- Zone.js 0.15.0
- Karma 6.4.0
- Jasmine 5.9.0

## Requisitos

- Node.js 20 o superior recomendado
- npm incluido con Node.js
- Backend levantado en `http://localhost:8080`

## Scripts disponibles

- `npm install`: instala dependencias
- `npm start`: inicia el servidor de desarrollo
- `npm run build`: genera el build de producción
- `npm test`: ejecuta pruebas

## Cómo levantar el proyecto

1. Abrir una terminal dentro de `front-sistema-inventario`
2. Ejecutar:

```bash
npm install
npm start
```

3. Abrir:

```text
http://localhost:4200
```

## Conexión con el backend

El frontend usa `proxy.conf.json` para redirigir:

- `/api` -> `http://localhost:8080`
- `/auth` -> `http://localhost:8080`

Por eso, en desarrollo, el backend debe estar ejecutándose primero.

## Estructura general

- `src/app/core`: servicios, guards e interceptores
- `src/app/features/auth`: login y registro
- `src/app/features/layout`: layout principal, menú y tema
- `src/app/features/categories`: gestión de categorías
- `src/app/features/products`: gestión de productos
- `src/app/features/orders`: gestión de pedidos
- `src/app/features/users`: gestión de usuarios
- `src/app/features/dashboard`: resumen y KPIs
- `src/app/features/reports`: reportes exportables

## Cómo abrirlo en VS Code

1. Abrir VS Code
2. Seleccionar `File > Open Folder`
3. Elegir la carpeta `front-sistema-inventario`
4. Abrir una terminal integrada
5. Ejecutar:

```bash
npm install
npm start
```

Sugerencias útiles:

- extensión Angular Language Service
- extensión ESLint si luego agregas linting


## Build y configuración

- Builder principal: `@angular/build:application`
- Configuración de desarrollo: source maps activos y optimizaciones desactivadas
- Configuración de producción: hashing activado y budgets configurados en `angular.json`

## Notas

- El proyecto usa componentes standalone.
- La UI utiliza Angular Material y estilos globales personalizados.
- En desarrollo, el tema y el estado de sesión usan `localStorage`.
