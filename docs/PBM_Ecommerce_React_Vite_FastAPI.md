# PBM — E-commerce Multi Categoría

## 1. Objetivo del Proyecto

Desarrollar una plataforma e-commerce moderna, escalable y mantenible que permita vender productos de cualquier categoría mediante una experiencia simple para clientes y una administración eficiente para gestores del sistema.

El sistema deberá permitir:

- Navegación libre sin autenticación para clientes.
- Gestión de carrito de compras.
- Generación de pedidos mediante WhatsApp.
- Panel administrativo protegido mediante autenticación.
- Gestión completa de productos, categorías e inventario.
- Arquitectura limpia y buenas prácticas de desarrollo.

---

# 2. Tecnologías

## Frontend
- React
- Vite
- React Router
- Context API / Zustand
- Axios
- TailwindCSS

## Backend
- FastAPI
- SQLAlchemy
- PostgreSQL
- JWT Authentication
- Pydantic

## Infraestructura
- Docker
- Nginx
- GitHub Actions
- VPS / Cloud Hosting

---

# 3. Arquitectura

## Arquitectura General

El proyecto seguirá una arquitectura desacoplada:

Frontend (React + Vite)
↓
API REST (FastAPI)
↓
Base de Datos (PostgreSQL)

## Principios
- Clean Architecture
- SOLID
- Separación de responsabilidades
- Componentización
- Escalabilidad
- Mantenibilidad

---

# 4. Roles del Sistema

## Cliente
No requiere autenticación.

Puede:
- Ver productos
- Ver categorías
- Buscar productos
- Agregar productos al carrito
- Modificar cantidades
- Eliminar productos
- Generar pedido por WhatsApp

## Administrador
Requiere autenticación.

Puede:
- Crear productos
- Editar productos
- Eliminar productos
- Gestionar stock
- Gestionar categorías
- Marcar productos disponibles/no disponibles
- Subir imágenes
- Ver pedidos generados

---

# 5. Funcionalidades del Cliente

## Home
- Banner principal
- Productos destacados
- Categorías principales

## Catálogo
- Grid de productos
- Filtros
- Buscador
- Categorías

## Página de Producto
Debe incluir:
- Slider de imágenes
- Nombre
- Precio
- Descripción
- Stock disponible
- Selector de cantidad
- Botón “Agregar al carrito”

## Carrito
Debe permitir:
- Ver productos agregados
- Modificar cantidades
- Eliminar productos
- Ver subtotal
- Generar pedido por WhatsApp

## Pedido por WhatsApp
El sistema generará automáticamente un mensaje:

Ejemplo:

Hola, quiero realizar el siguiente pedido:

- Producto A x2
- Producto B x1

Total: $100

---

# 6. Funcionalidades del Administrador

## Dashboard
- Resumen general
- Productos
- Categorías
- Stock

## Gestión de Productos
Campos:
- Nombre
- Precio
- Descripción
- Categoría
- Stock
- Estado
- Imágenes

## Gestión de Categorías
- Crear
- Editar
- Eliminar

## Gestión de Inventario
- Actualizar stock
- Marcar disponibilidad

---

# 7. Estructura Frontend

src/
├── components/
├── pages/
├── routes/
├── services/
├── hooks/
├── store/
├── layouts/
├── context/
├── assets/
└── utils/

---

# 8. Estructura Backend

app/
├── api/
├── models/
├── schemas/
├── services/
├── repositories/
├── core/
├── database/
├── middleware/
└── main.py

---

# 9. Base de Datos

## Tabla Products
- id
- name
- description
- price
- stock
- status
- category_id
- created_at

## Tabla Categories
- id
- name
- created_at

## Tabla ProductImages
- id
- product_id
- image_url

## Tabla AdminUsers
- id
- username
- password_hash

---

# 10. API Endpoints

## Productos
GET /products
GET /products/{id}
POST /products
PUT /products/{id}
DELETE /products/{id}

## Categorías
GET /categories
POST /categories

## Autenticación
POST /auth/login

---

# 11. Seguridad

- JWT Authentication
- Hash de contraseñas
- Validaciones backend
- Protección CORS
- Variables de entorno

---

# 12. Buenas Prácticas

- Código modular
- Componentes reutilizables
- Manejo centralizado de errores
- Validaciones tipadas
- Convenciones de nombres
- Commits semánticos

---

# 13. MVP Inicial

## Incluye
- Catálogo
- Página de producto
- Carrito
- WhatsApp Checkout
- Panel admin básico
- CRUD productos
- CRUD categorías

## No Incluye
- Pasarela de pagos
- Multiusuarios
- Analytics avanzados

---

# 14. Futuras Mejoras

- Pasarela de pagos
- Favoritos
- Cupones
- Historial de pedidos
- Dashboard avanzado
- SEO avanzado
- Multi idioma

---

# 15. Resultado Esperado

Una plataforma e-commerce moderna, rápida y escalable, preparada para vender productos de cualquier categoría y administrable fácilmente mediante un panel seguro.
