# EasyCryptoBuy - Pagos con criptomonedas para tiendas online

## 📋 Visión General

EasyCryptoBuy demuestra cómo integrar pagos con criptomonedas en una tienda online de forma segura. Desarrollado como proyecto del Máster en Desarrollo Full Stack y Blockchain.

La tienda incluida es una **tienda demo, minimalista a propósito**: lo importante del proyecto no es la construcción de un e-commerce como tal, sino la **integración de los pagos con cripto y la seguridad implementada en torno a ellos**. Ese sistema de pagos puede integrarse en otras tiendas online o bien partir de esta tienda y escalarla y adaptarla a las necesidades de cada negocio.

## ✨ Características Principales

### 🛍️ Para Clientes
- **Catálogo de productos** con imágenes, categorías y búsqueda
- **Carrito de compras** persistente entre sesiones
- **Pagos con criptomonedas**: ETH, USDT, USDC y LINK (ampliable a otros tokens ERC-20)
- **Panel personal** con historial de compras y facturas en PDF
- **Registro e inicio de sesión con la wallet**, firmando un mensaje (sin contraseñas)

### 🏢 Para Empresas
- **Dashboard analítico** con ingresos, usuarios activos, transacciones y valor del inventario
- **Gestión de productos** (crear, editar, retirar, stock)
- **Seguimiento de ventas y pedidos**
- **Gestión de clientes** y su historial de compras

### 🔒 Seguridad
- **Verificación on-chain de cada pago**: un pedido solo se confirma si la transacción va al contrato de pagos, es de ese pedido, la envía la wallet del cliente, usa el token del pedido y cubre su importe
- **Importe calculado en el servidor**: el backend calcula cuántos tokens cubren el pedido con su propio precio (CoinGecko) y rechaza importes inferiores
- **Firma con nonce de un solo uso** para registrarse e iniciar sesión; el mensaje caduca a los 2 minutos
- **Permisos por wallet**: cada cliente solo accede a sus pedidos, detalles y facturas; el panel de empresa exige ser administrador
- **Rate limiting por IP** en el registro y el inicio de sesión, teniendo en cuenta el proxy inverso
- **Reserva atómica del stock**: dos compras simultáneas no pueden vender más unidades de las que hay
- **Sesiones JWT** de 15 minutos con token de refresco

## 🛠️ Stack Tecnológico

### Frontend
- **React 19** con TypeScript y **Vite**
- **Chakra UI v3** para componentes y diseño
- **Wagmi** + **Viem** para la integración con la blockchain
- **Axios** para la comunicación con la API

### Backend
- **Django 5.2** + **Django REST Framework**
- **PostgreSQL** y **Redis** en producción; **SQLite** en desarrollo
- **Web3.py** para leer la blockchain y verificar los pagos
- **JWT** (SimpleJWT) para las sesiones
- **ReportLab** para las facturas en PDF

### Blockchain
- **Smart contract** en Solidity (`frontend/src/contracts/PaymentContract.sol`)
- **Redes**: Ethereum Mainnet y Sepolia Testnet
- **Tokens**: ETH, USDT, USDC y LINK; el contrato puede ampliarse fácilmente a otros tokens ERC-20

## 🚀 Puesta en marcha en local

### Prerrequisitos
- Node.js 18+ y Yarn
- Python 3.12 (se recomienda [uv](https://docs.astral.sh/uv/) para instalarlo)
- MetaMask u otra wallet compatible, en la red Sepolia

### Backend

```bash
cd backend

# Entorno virtual con Python 3.12 (con uv)
uv venv --python 3.12 env
uv pip install --python env/bin/python -r requirements.txt

# Variables de entorno
cp .env.example .env
# Edita .env: SECRET_KEY, WEB3_PROVIDER, WEB3_WS_PROVIDER, contrato y tokens

# Base de datos y productos de demostración
env/bin/python manage.py migrate
env/bin/python manage.py seed_demo_products
```

### Frontend

```bash
cd frontend
yarn install

cp .env.example .env
# Edita .env: dirección del contrato y de los tokens

# Que el frontend local use el backend local (en lugar del de producción)
echo "VITE_API_URL=http://localhost:8000/api" > .env.development.local
```

### Arrancar la app

Desde la raíz del proyecto:

```bash
./run_app.sh
```

Arranca el backend (http://localhost:8000), el listener de pagos y el frontend (http://localhost:5173). `Ctrl+C` detiene los tres. La landing está en `/` y la tienda en `/dashboard`.

### Configuración Blockchain

1. Configura la **red Sepolia** en MetaMask
2. Obtén **Sepolia ETH** de un faucet
3. Rellena en `backend/.env` los nodos RPC (`WEB3_PROVIDER` por HTTP y `WEB3_WS_PROVIDER` por WebSocket) y las direcciones del contrato y los tokens

### Tests

```bash
cd backend && env/bin/python manage.py test
```

## 📦 Despliegue

En el servidor, desde el proyecto:

```bash
bash scripts/deploy.sh            # git pull y reconstruye solo lo que ha cambiado
bash scripts/deploy.sh --seed     # además, carga los productos demo que falten
bash scripts/deploy.sh --force    # reconstruye todo
```

El contenedor del backend aplica las migraciones al arrancar.

## 📊 Funcionamiento Técnico

### Autenticación por wallet
1. El frontend pide un **nonce** al backend (`GET /api/users/get-wallet-nonce/{wallet}`), válido 5 minutos.
2. La wallet firma un mensaje JSON con el nonce, la fecha y el contexto (`login` o `register`).
3. El backend comprueba la firma, el nonce, la fecha y el contexto, consume el nonce y devuelve los tokens JWT.

### Proceso de pago
1. El cliente registra el pedido (`register-transaction`). El backend valida el stock, lo reserva y comprueba que el importe en tokens cubre el total con su propio precio.
2. La wallet paga al contrato indicando el número de pedido.
3. El contrato emite un evento `PaymentReceived`:

```solidity
// frontend/src/contracts/PaymentContract.sol
function payETH(uint256 transactionId) external payable {
    require(msg.value > 0, "Amount must be > 0");
    emit PaymentReceived(msg.sender, msg.value, address(0), "ETH", transactionId);
}

function _processPayment(address token, uint256 amount, string memory currency, uint256 transactionId) private {
    require(amount > 0, "Amount must be > 0");
    IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
    emit PaymentReceived(msg.sender, amount, token, currency, transactionId);
}
```

4. El backend confirma el pedido solo después de verificar la transacción en la blockchain (`backend/payments/verification.py`). Lo hacen el endpoint `update-transaction`, el listener de eventos y el comando `check_pending_transactions`, todos con la misma comprobación:

```python
# backend/payments/verification.py (resumen)
order_events = [e for e in events
                if e["address"] == contract and e["args"]["transactionId"] == tx.id]
for event in order_events:
    args = event["args"]
    if (args["sender"] == tx.wallet_address
            and args["token"] == expected_token_address(tx.token)
            and args["amount"] >= required_units(tx.amount, tx.token)):
        return PaymentCheck(True)
```

Si un pago no se puede verificar, el pedido no se confirma; `check_pending_transactions` lo marca como fallido y devuelve el stock.

## 🎯 Estructura del Proyecto

```
easycryptobuy/
├── backend/                  # Django REST API
│   ├── users/               # Registro y autenticación con wallet
│   ├── accounts/            # Login de empresa (administradores)
│   ├── company/             # Productos, dashboard y gestión de la tienda
│   ├── payments/            # Pedidos, verificación de pagos, facturas, listener
│   └── config/              # Configuración de Django
├── frontend/                 # React + TypeScript (Vite)
│   └── src/
│       ├── app/             # Entradas de la tienda y del panel de empresa
│       ├── features/        # landing, legal, user (tienda), company (panel)
│       ├── shared/          # Componentes, hooks, tipos y utilidades
│       └── contracts/       # Smart contract en Solidity
├── docker/                   # Dockerfiles de backend y frontend
├── scripts/deploy.sh         # Despliegue en el servidor
└── run_app.sh                # Arranque en local
```

## 🔧 API Endpoints Principales

### Usuarios y autenticación
- `GET /api/users/get-wallet-nonce/{wallet}` - Obtener un nonce para firmar
- `POST /api/users/register-wallet` - Registrar una wallet (requiere firma)
- `POST /api/users/wallet-auth` - Iniciar sesión con la wallet (requiere firma)
- `GET /api/users/verify-token` - Verificar el token JWT
- `GET|PATCH /api/users/user-profile` - Perfil del usuario
- `POST /api/accounts/company-login/` - Login de administradores

### Productos
- `GET /api/company/products/` - Listar productos
- `POST /api/company/products/` - Crear producto (admin)
- `PUT /api/company/products/{id}/` - Actualizar producto (admin)

### Pagos (solo los pedidos propios)
- `POST /api/payments/register-transaction` - Registrar un pedido
- `PUT /api/payments/update-transaction/{id}` - Asociar la transacción verificada
- `DELETE /api/payments/delete-transaction/{id}` - Cancelar un pedido pendiente
- `GET /api/payments/get-transactions-by-wallet/{wallet}` - Historial de pedidos
- `GET /api/payments/get-transaction-detail/{hash}` - Detalle de un pedido
- `GET /api/payments/generate-invoice/{id}` - Factura en PDF

### Panel de empresa (admin)
- `GET /api/company/company-dashboard` - Métricas de la tienda
- `GET /api/company/get-all-orders` - Pedidos
- `GET /api/company/get-all-users` - Clientes

## 🌐 Redes y Tokens

- **Ethereum Mainnet** - Transacciones reales con tokens reales
- **Sepolia Testnet** - Entorno de desarrollo y pruebas (recomendado para la demo)

Tokens aceptados hoy por el contrato: **ETH**, **USDT**, **USDC** y **LINK**. El contrato puede ampliarse fácilmente a otros tokens ERC-20.

### Añadir un token ERC-20

1. **Contrato** (`frontend/src/contracts/PaymentContract.sol`): añade la dirección del token y su función de pago (como `payUSDC`), que llama a `_processPayment`. Despliega el contrato de nuevo y actualiza su ABI en el backend (`PAYMENT_CONTRACT_ABI` en `backend/config/settings.py`) y en el frontend (`frontend/src/abis/PAYMENT_CONTRACT_ABI.json`).
2. **Backend**:
   - `TOKEN_ADDRESSES` en `backend/config/settings.py` y la variable en `backend/.env`
   - `TOKEN_DECIMALS` en `backend/payments/verification.py`
   - `TOKEN_COINGECKO_IDS` en `backend/payments/_services/coingecko.py`
3. **Frontend**:
   - `TOKEN_DECIMALS`, `CONTRACT_ADDRESSES` y la función de pago en `frontend/src/features/user/Payment/Payment.tsx`
   - la opción del selector en `frontend/src/features/user/Payment/PaymentForm.tsx`
   - el id de CoinGecko en `frontend/src/shared/hooks/useTokenPrices.ts`
   - la variable `VITE_<TOKEN>_ADDRESS` en `frontend/.env`

## 🛡️ Consideraciones de Seguridad

Además de las medidas de la sección [Seguridad](#-seguridad):

- **Las claves privadas** nunca salen de la wallet del usuario: las transacciones y los mensajes se firman en el cliente
- **El backend no custodia fondos**: los pagos van al smart contract
- **Los pagos se confirman con eventos on-chain** verificados, nunca con datos enviados por el navegador

## 📈 Métricas y Analytics

El panel de empresa muestra:

- **Ingresos totales**
- **Usuarios activos** (últimos 30 días)
- **Transacciones totales** históricas
- **Valor del inventario** actual
- **Productos más vendidos**
- **Evolución diaria** de las transacciones

## 🚦 Estado del Proyecto

### ✅ Completado
- [x] Registro y autenticación con wallet
- [x] Catálogo de productos con categorías y búsqueda
- [x] Carrito persistente
- [x] Pagos con ETH, USDT, USDC y LINK con verificación on-chain
- [x] Dashboard y gestión de la tienda
- [x] Facturas en PDF
- [x] Tests del backend (pagos, permisos, autenticación y stock)

### 🚧 Posibles ampliaciones
- [ ] Notificaciones por email
- [ ] Más redes y tokens
- [ ] Gestión de envíos
- [ ] Paquete reutilizable para integrar los pagos en otras tiendas

## 🤝 Contribución

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 👨‍💻 Desarrollo

Desarrollado como parte del **Máster en Desarrollo Full Stack y Blockchain**, demostrando competencias en:

- Integración de tecnologías blockchain en aplicaciones reales
- Diseño de interfaces de usuario intuitivas y responsivas
- Implementación de medidas de seguridad robustas
- Desarrollo de sistemas backend eficientes y escalables

## 📞 Contacto

Para preguntas sobre el proyecto o oportunidades de colaboración:

- **Email**: jaterli.dev@gmail.com
- **LinkedIn**: [Linkedin](https://www.linkedin.com/in/jaterli/)
- **Portfolio**: [jaterli.com](https://jaterli.com)

---

**EasyCryptoBuy** - Pagos con criptomonedas, verificados en la blockchain 🌐💳
