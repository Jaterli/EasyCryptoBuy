// LandingPage.tsx: página de presentación de EasyCryptoBuy para tiendas online
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Flex, Heading, HStack, Image, Link, SimpleGrid, Text, VStack } from "@chakra-ui/react";
import { IconType } from "react-icons";
import {
  FaBoxes, FaChartLine, FaCheck, FaClock, FaCoins, FaExpandArrowsAlt, FaFileInvoice, FaFlask, FaKey,
  FaPlug, FaShieldAlt, FaShoppingCart, FaTags, FaThLarge, FaUsers,
} from "react-icons/fa";
import { Logo } from "@/shared/components/Logo";
import { ColorModeButton } from "@/shared/components/ui/color-mode";
import Footer from "@/shared/components/Footer";
import { PAGE_MAX_W, PAGE_PX } from "@/shared/layout";

const SECTION_BORDER = { borderTopWidth: "1px", borderColor: "var(--separator)" } as const;
const ALT_BG = { base: "#F1F3FA", _dark: "#0E1428" };

type Feature = { icon: IconType; title: string; body: string };

const STORE_FEATURES: Feature[] = [
  { icon: FaChartLine, title: "Dashboard analítico", body: "Ingresos, usuarios activos y métricas en tiempo real." },
  { icon: FaTags, title: "Gestión de productos", body: "Crea, edita y retira artículos y su stock." },
  { icon: FaBoxes, title: "Ventas y pedidos", body: "Sigue cada pedido desde el pago hasta la entrega." },
  { icon: FaUsers, title: "Gestión de clientes", body: "Consulta el historial de compras de cada cliente." },
  { icon: FaFileInvoice, title: "Facturas en PDF", body: "Generadas automáticamente para cada venta confirmada." },
];

const CLIENT_FEATURES: Feature[] = [
  { icon: FaThLarge, title: "Catálogo de productos", body: "Imágenes y descripciones detalladas de cada artículo." },
  { icon: FaShoppingCart, title: "Carrito persistente", body: "Lo que añades sigue ahí cuando vuelves." },
  { icon: FaCoins, title: "Pagos con criptomonedas", body: "ETH, USDT, USDC y LINK, ampliable a otros tokens ERC-20." },
  { icon: FaClock, title: "Su propio panel", body: "Historial de pedidos y transacciones en un solo sitio." },
  { icon: FaKey, title: "Acceso con su wallet", body: "Autenticación mediante firma criptográfica." },
];

const DEMO_POINTS: Feature[] = [
  {
    icon: FaShieldAlt,
    title: "Lo importante: pagos y seguridad",
    body: "Firma con la wallet en lugar de contraseñas, verificación on-chain de cada pago (contrato, pedido, wallet, token e importe) y permisos para que cada cliente solo acceda a lo suyo.",
  },
  {
    icon: FaPlug,
    title: "Integrable en otras tiendas",
    body: "El sistema de pagos con cripto (smart contract, verificación y confirmación de pedidos) puede integrarse en otra tienda online que ya exista.",
  },
  {
    icon: FaExpandArrowsAlt,
    title: "O escalar esta tienda",
    body: "También se puede partir de esta tienda y ampliarla y adaptarla a las necesidades de cada negocio: catálogo, envíos, más tokens o más redes.",
  },
];

const STEPS = [
  { title: "Conecta tu wallet", body: "MetaMask o cualquier wallet compatible, en Mainnet o Sepolia." },
  { title: "Firma para entrar", body: "Una firma criptográfica verifica tu identidad. Sin contraseñas que robar." },
  { title: "Llena tu carrito", body: "El carrito se guarda entre sesiones: vuelve cuando quieras." },
  { title: "Paga on-chain", body: "El smart contract registra el pago y el pedido se confirma al validarse la transacción." },
];

const SECURITY = [
  { title: "Verificación on-chain", body: "Un pedido solo se confirma si el pago es de su contrato, de ese pedido, de la wallet del cliente, con su token y por el importe completo." },
  { title: "Importe calculado en el servidor", body: "El backend calcula cuántos tokens cubren el pedido con su propio precio y rechaza importes inferiores." },
  { title: "Firma con nonce de un solo uso", body: "Registro e inicio de sesión firmando con la wallet: el nonce se usa una vez y el mensaje caduca a los 2 minutos." },
  { title: "Cada cliente, solo lo suyo", body: "Pedidos, detalles y facturas solo son accesibles para la wallet que los creó." },
  { title: "Límite de peticiones por IP", body: "Freno a los ataques de fuerza bruta en el registro y el inicio de sesión." },
  { title: "Sesiones JWT cortas", body: "Tokens de acceso de 15 minutos que se renuevan con un token de refresco." },
]

const TOKENS = [
  { sym: "ETH", name: "Ether" },
  { sym: "USDT", name: "Tether" },
  { sym: "USDC", name: "USD Coin" },
];

// Tokens que acepta hoy el contrato (el selector del carrito de ejemplo muestra los tres primeros)
const ACCEPTED_TOKENS = [...TOKENS, { sym: "LINK", name: "Chainlink" }];

// Carrito de ejemplo con productos de la tienda demo
const DEMO_CART = [
  { name: "Taladro Percutor Inalámbrico 18 V", qty: 1, price: 79.9 },
  { name: "Linterna LED Recargable", qty: 1, price: 16.75 },
  { name: "Cinta de Teflón (Pack de 5)", qty: 2, price: 2.4 },
];

const formatUSD = (value: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" }).format(value);

// Fragmento del contrato real (frontend/src/contracts/PaymentContract.sol)
const CONTRACT_SNIPPET = `function payETH(uint256 transactionId) external payable {
  require(msg.value > 0, "Amount must be > 0");
  emit PaymentReceived(
    msg.sender, msg.value, address(0), "ETH", transactionId
  );
}

function _processPayment(
  address token, uint256 amount,
  string memory currency, uint256 transactionId
) private {
  require(amount > 0, "Amount must be > 0");
  IERC20(token).safeTransferFrom(
    msg.sender, address(this), amount
  );
  emit PaymentReceived(
    msg.sender, amount, token, currency, transactionId
  );
}`;

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <Text fontFamily="mono" fontSize="xs" letterSpacing="0.08em" color="brand.fg" textTransform="uppercase">
      {children}
    </Text>
  );
}

function SectionTitle({ eyebrow, title, body, center }: { eyebrow: string; title: string; body?: string; center?: boolean }) {
  return (
    <VStack align={center ? "center" : "flex-start"} textAlign={center ? "center" : "left"} gap={3} maxW="680px" mx={center ? "auto" : undefined}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Heading as="h2" fontSize={{ base: "3xl", md: "4xl" }} lineHeight="1.1" fontWeight="600">
        {title}
      </Heading>
      {body && <Text color="fg.muted" fontSize={{ base: "md", md: "lg" }}>{body}</Text>}
    </VStack>
  );
}

function Panel({ children, ...rest }: React.ComponentProps<typeof Box>) {
  return (
    <Box p={{ base: 5, md: 7 }} borderWidth="1px" borderColor="var(--card-border-color)" borderRadius="16px" bg="bg.panel" {...rest}>
      {children}
    </Box>
  );
}

function Section({ id, alt, children }: { id?: string; alt?: boolean; children: React.ReactNode }) {
  return (
    <Box as="section" id={id} {...SECTION_BORDER} bg={alt ? ALT_BG : undefined} scrollMarginTop="72px">
      <Box maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX} py={{ base: 16, md: 24 }}>
        {children}
      </Box>
    </Box>
  );
}

function CheckoutCard() {
  const [token, setToken] = useState("USDC");
  const total = DEMO_CART.reduce((acc, item) => acc + item.price * item.qty, 0);

  return (
    <Box
      w="full"
      maxW="440px"
      p={{ base: 5, sm: 7 }}
      borderRadius="20px"
      borderWidth="1px"
      borderColor="var(--card-border-color)"
      bg="bg.panel"
      boxShadow={{ base: "0 24px 60px rgba(20, 26, 46, 0.12)", _dark: "0 30px 80px rgba(0, 0, 0, 0.45)" }}
    >
      <VStack align="stretch" gap={5}>
        <Flex justify="space-between" align="center" gap={3}>
          <Heading as="h3" fontSize="lg" fontWeight="600">Carrito de ejemplo</Heading>
          <Text fontFamily="mono" fontSize="sm" color="fg.muted" whiteSpace="nowrap" flexShrink={0}>0x71C…9A3f</Text>
        </Flex>

        <VStack align="stretch" gap={3}>
          {DEMO_CART.map((item, i) => (
            <Flex
              key={item.name}
              justify="space-between"
              gap={3}
              fontSize="sm"
              pb={i < DEMO_CART.length - 1 ? 3 : 0}
              borderBottomWidth={i < DEMO_CART.length - 1 ? "1px" : 0}
              borderColor="var(--separator)"
            >
              <Text lineClamp={1}>{item.name} × {item.qty}</Text>
              <Text color="fg.muted" flexShrink={0}>{formatUSD(item.price * item.qty)}</Text>
            </Flex>
          ))}
        </VStack>

        <Box>
          <Text fontSize="xs" color="fg.muted" mb={2} id="token-picker-label">Paga con</Text>
          <SimpleGrid columns={3} gap={2} role="group" aria-labelledby="token-picker-label">
            {TOKENS.map(({ sym }) => (
              <Button
                key={sym}
                variant={sym === token ? "subtle" : "outline"}
                aria-pressed={sym === token}
                onClick={() => setToken(sym)}
                borderWidth={sym === token ? "1.5px" : "1px"}
                borderColor={sym === token ? "brand.solid" : "var(--card-border-color)"}
              >
                {sym}
              </Button>
            ))}
          </SimpleGrid>
        </Box>

        <Flex justify="space-between" align="baseline">
          <Text color="fg.muted" fontSize="sm">Total</Text>
          <Text fontFamily="heading" fontSize="2xl" fontWeight="600">{formatUSD(total)}</Text>
        </Flex>
        <Text fontSize="xs" color="fg.muted" mt={-3} textAlign="right">
          se convierte a {token} al pagar
        </Text>

        <Button size="lg" borderRadius="lg" tabIndex={-1} aria-hidden="true" pointerEvents="none">
          Pagar con {token}
        </Button>

        <HStack
          gap={2.5}
          px={3.5}
          py={3}
          borderRadius="lg"
          fontSize="sm"
          bg={{ base: "#ECFDF5", _dark: "#0E1A1E" }}
          color={{ base: "#166534", _dark: "#A7F3D0" }}
          borderWidth="1px"
          borderColor={{ base: "#BBF7D0", _dark: "#1F4A43" }}
        >
          <FaCheck aria-hidden="true" />
          <Text>Pago verificado on-chain · factura lista</Text>
        </HStack>
      </VStack>
    </Box>
  );
}

export default function LandingPage() {
  const [audience, setAudience] = useState<"store" | "clients">("store");
  const features = audience === "store" ? STORE_FEATURES : CLIENT_FEATURES;

  return (
    <Box minH="100vh" bg="bg" color="fg">
      {/* Cabecera */}
      <Box as="header" position="sticky" top={0} zIndex={10} bg="var(--nav-bg-color)" backdropFilter="blur(10px)" borderBottomWidth="1px" borderColor="var(--separator)">
        <Flex as="nav" bg="transparent" borderBottom="none" maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX} py={3} align="center" justify="space-between" gap={{ base: 2, md: 4 }}>
          <RouterLink to="/" aria-label="EasyCryptoBuy, inicio">
            <Logo />
          </RouterLink>
          <HStack gap={{ base: 1, md: 6 }} fontSize="sm" flexShrink={0}>
            <HStack gap={6} display={{ base: "none", md: "flex" }} color="fg.muted">
              <Link href="#demo" _hover={{ color: "fg" }}>La demo</Link>
              <Link href="#como" _hover={{ color: "fg" }}>Cómo funciona</Link>
              <Link href="#funciones" _hover={{ color: "fg" }}>Funciones</Link>
              <Link href="#seguridad" _hover={{ color: "fg" }}>Seguridad</Link>
            </HStack>
            <ColorModeButton />
            <Button asChild borderRadius="lg" size={{ base: "sm", md: "md" }}>
              <RouterLink to="/dashboard" aria-label="Probar la tienda demo">
                {/* Texto más corto en móvil para que la cabecera quepa en una fila */}
                <Box as="span" display={{ base: "none", md: "inline" }}>Probar la tienda demo</Box>
                <Box as="span" display={{ base: "inline", md: "none" }} css={{ "@media (max-width: 359px)": { display: "none" } }}>Tienda demo</Box>
                <Box as="span" display="none" css={{ "@media (max-width: 359px)": { display: "inline" } }}>Demo</Box>
              </RouterLink>
            </Button>
          </HStack>
        </Flex>
      </Box>

      {/* Hero */}
      <Flex
        as="section"
        id="top"
        maxW={PAGE_MAX_W}
        mx="auto"
        px={PAGE_PX}
        pt={{ base: 14, md: 24 }}
        pb={{ base: 16, md: 28 }}
        gap={{ base: 12, lg: 16 }}
        direction={{ base: "column", lg: "row" }}
        align="center"
      >
        <VStack align="flex-start" gap={7} flex="1.1" minW={0}>
          <HStack gap={2} px={3.5} py={1.5} borderRadius="full" borderWidth="1px" borderColor="var(--card-border-color)" fontFamily="mono" fontSize="xs" color="brand.fg">
            <Box w="8px" h="8px" borderRadius="full" bg="green.400" />
            Ethereum Mainnet · Sepolia Testnet
          </HStack>
          <Heading as="h1" fontSize={{ base: "4xl", md: "5xl", xl: "6xl" }} lineHeight="1.04" letterSpacing="-0.02em" fontWeight="700">
            Acepta pagos en cripto en tu tienda online.
          </Heading>
          <Text fontSize={{ base: "md", md: "lg" }} color="fg.muted" maxW="540px">
            Tus clientes pagan con ETH, USDT, USDC o LINK desde su wallet. Cada pago se verifica on-chain
            antes de confirmar el pedido y llega al panel de la tienda con su factura en PDF.
          </Text>
          <HStack
            align="flex-start"
            gap={3}
            px={4}
            py={3}
            maxW="540px"
            borderRadius="lg"
            borderWidth="1px"
            borderColor="var(--card-border-color)"
            bg="brand.subtle"
            fontSize="sm"
          >
            <Box color="brand.fg" pt="3px" flexShrink={0}><FaFlask aria-hidden="true" /></Box>
            <Text>
              <b>Esto es una tienda demo</b>, minimalista a propósito: lo importante del proyecto no es la tienda, sino
              la integración de los pagos con cripto y la seguridad que los rodea.{" "}
              <Link href="#demo" color="brand.fg" fontWeight="500">Saber más</Link>
            </Text>
          </HStack>
          <Flex gap={3} wrap="wrap">
            <Button asChild size="lg" borderRadius="lg">
              <RouterLink to="/dashboard">Probar la tienda demo</RouterLink>
            </Button>
            <Button asChild size="lg" borderRadius="lg" variant="outline">
              <RouterLink to="/company/company-login">Acceso empresa</RouterLink>
            </Button>
          </Flex>
          <Text fontSize="sm" color="fg.muted">
            Sin pasarelas de pago de terceros: el cobro lo gestiona un smart contract.
          </Text>
        </VStack>
        <Flex flex="1" minW={0} justify="center" w="full">
          <Image
            src="/hero.webp"
            alt="Bolsa de la compra con el logo de Ethereum rodeada de ETH, USDT y USDC, un pago verificado on-chain y su factura en PDF"
            width={1200}
            height={900}
            w="full"
            maxW="560px"
            h="auto"
            borderRadius="24px"
            borderWidth="1px"
            borderColor="var(--card-border-color)"
            boxShadow={{ base: "0 24px 60px rgba(20, 26, 46, 0.12)", _dark: "0 30px 80px rgba(0, 0, 0, 0.45)" }}
            fetchPriority="high"
          />
        </Flex>
      </Flex>

      {/* Sobre esta demo */}
      <Section id="demo">
        <VStack align="stretch" gap={12}>
          <SectionTitle
            eyebrow="Sobre esta demo"
            title="Una tienda sencilla para centrarse en lo que importa: los pagos en cripto."
            body="La tienda es deliberadamente minimalista. No pretende ser un e-commerce completo: sirve para demostrar, de principio a fin, cómo integrar pagos con criptomonedas de forma segura en una tienda online."
          />
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={5}>
            {DEMO_POINTS.map(({ icon: IconComp, title, body }) => (
              <Panel key={title}>
                <Flex w="44px" h="44px" mb={4} align="center" justify="center" borderRadius="lg" bg="brand.subtle" color="brand.fg">
                  <IconComp aria-hidden="true" />
                </Flex>
                <Heading as="h3" fontSize="lg" fontWeight="600" mb={2}>{title}</Heading>
                <Text color="fg.muted" fontSize="sm">{body}</Text>
              </Panel>
            ))}
          </SimpleGrid>
        </VStack>
      </Section>

      {/* Cómo funciona */}
      <Section id="como" alt>
        <VStack align="stretch" gap={12}>
          <SectionTitle eyebrow="Cómo funciona" title="Así compran tus clientes, en cuatro pasos." />
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={5}>
            {STEPS.map((step, i) => (
              <Panel key={step.title}>
                <Text fontFamily="mono" fontSize="sm" color="brand.fg" mb={3}>{String(i + 1).padStart(2, "0")}</Text>
                <Heading as="h3" fontSize="lg" fontWeight="600" mb={2}>{step.title}</Heading>
                <Text color="fg.muted" fontSize="sm">{step.body}</Text>
              </Panel>
            ))}
          </SimpleGrid>
        </VStack>
      </Section>

      {/* Funciones */}
      <Section id="funciones">
        <VStack align="stretch" gap={10}>
          <Flex justify="space-between" align={{ base: "flex-start", md: "flex-end" }} gap={6} wrap="wrap">
            <SectionTitle eyebrow="Funciones" title="Una plataforma, dos lados del mostrador." />
            <HStack role="group" aria-label="Elegir público" p={1} gap={1} borderWidth="1px" borderColor="var(--card-border-color)" borderRadius="xl" bg="bg.panel" w={{ base: "full", md: "auto" }}>
              <Button
                flex={{ base: 1, md: "none" }}
                px={{ base: 2, md: 4 }}
                variant={audience === "store" ? "solid" : "ghost"}
                aria-pressed={audience === "store"}
                onClick={() => setAudience("store")}
                borderRadius="lg"
              >
                Para tu tienda
              </Button>
              <Button
                flex={{ base: 1, md: "none" }}
                px={{ base: 2, md: 4 }}
                variant={audience === "clients" ? "solid" : "ghost"}
                aria-pressed={audience === "clients"}
                onClick={() => setAudience("clients")}
                borderRadius="lg"
              >
                Para tus clientes
              </Button>
            </HStack>
          </Flex>
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={5}>
            {features.map(({ icon: IconComp, title, body }) => (
              <Panel key={title} bg="transparent">
                <Flex gap={4} align="flex-start">
                  <Flex flexShrink={0} w="44px" h="44px" align="center" justify="center" borderRadius="lg" bg="brand.subtle" color="brand.fg">
                    <IconComp aria-hidden="true" />
                  </Flex>
                  <Box minW={0}>
                    <Heading as="h3" fontSize="md" fontWeight="600" mb={1}>{title}</Heading>
                    <Text color="fg.muted" fontSize="sm">{body}</Text>
                  </Box>
                </Flex>
              </Panel>
            ))}
          </SimpleGrid>
        </VStack>
      </Section>

      {/* Seguridad */}
      <Section id="seguridad" alt>
        {/* En columna, align="stretch": si no, el <pre> fija el ancho de la columna y desborda */}
        <Flex gap={{ base: 10, lg: 14 }} direction={{ base: "column", lg: "row" }} align={{ base: "stretch", lg: "flex-start" }}>
          <VStack align="stretch" gap={6} flex="1" minW={0} w="full">
            <SectionTitle
              eyebrow="Seguridad"
              title="Cada pago, comprobado en la cadena."
              body="El contrato registra cada pago con un evento PaymentReceived que identifica el pedido. El backend no lo da por pagado hasta comprobar ese evento en la blockchain."
            />
            <Box
              as="pre"
              m={0}
              p={5}
              borderRadius="14px"
              bg="#080C18"
              color="#CBD5E1"
              borderWidth="1px"
              borderColor="#222B47"
              fontFamily="mono"
              fontSize="13px"
              lineHeight="1.7"
              overflowX="auto"
            >
              {CONTRACT_SNIPPET}
            </Box>
          </VStack>
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4} flex="1.1" minW={0} w="full">
            {SECURITY.map((item) => (
              <Panel key={item.title} p={5}>
                <Heading as="h3" fontSize="md" fontWeight="600" mb={1}>{item.title}</Heading>
                <Text color="fg.muted" fontSize="sm">{item.body}</Text>
              </Panel>
            ))}
          </SimpleGrid>
        </Flex>
      </Section>

      {/* Tokens */}
      <Section id="tokens">
        <Flex direction={{ base: "column", lg: "row" }} gap={{ base: 12, lg: 16 }} align={{ base: "stretch", lg: "center" }}>
        <VStack align="flex-start" gap={8} flex="1" minW={0}>
          <SectionTitle
            eyebrow="Tokens y redes"
            title="Tus clientes pagan con lo que ya tienen en su wallet."
            body="El contrato acepta hoy ETH, USDT, USDC y LINK, y puede ampliarse fácilmente a otros tokens ERC-20. El precio en USD se convierte al token elegido en el momento del pago."
          />
          <Flex wrap="wrap" gap={3}>
            {ACCEPTED_TOKENS.map((t) => (
              <Box key={t.sym} minW="130px" px={6} py={4} borderWidth="1px" borderColor="var(--card-border-color)" borderRadius="16px" textAlign="left">
                <Text fontFamily="heading" fontSize="2xl" fontWeight="700">{t.sym}</Text>
                <Text fontSize="sm" color="fg.muted">{t.name}</Text>
              </Box>
            ))}
            <Box minW="130px" px={6} py={4} borderWidth="1px" borderStyle="dashed" borderColor="var(--border-color)" borderRadius="16px" textAlign="left">
              <Text fontFamily="heading" fontSize="2xl" fontWeight="700" color="brand.fg">ERC-20</Text>
              <Text fontSize="sm" color="fg.muted">ampliable a otros</Text>
            </Box>
          </Flex>
          <Text fontFamily="mono" fontSize="sm" color="fg.muted">
            React · Chakra UI · Wagmi + Viem · Django REST · PostgreSQL · Web3.py · Solidity
          </Text>
        </VStack>
        <Flex flex="1" minW={0} justify="center" w="full">
          <CheckoutCard />
        </Flex>
        </Flex>
      </Section>

      {/* Llamada final */}
      <Box as="section" id="empezar" {...SECTION_BORDER}>
        <Box maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX} py={{ base: 16, md: 24 }}>
          <Flex
            px={{ base: 7, md: 12 }}
            py={{ base: 10, md: 16 }}
            borderRadius="24px"
            bg="brand.400"
            color="#0B1020"
            justify="space-between"
            align={{ base: "flex-start", md: "center" }}
            direction={{ base: "column", md: "row" }}
            gap={8}
          >
            <Box maxW="560px">
              <Heading as="h2" fontSize={{ base: "3xl", md: "4xl" }} lineHeight="1.08" fontWeight="700" color="#0B1020" mb={3}>
                Lleva los pagos en cripto a tu tienda.
              </Heading>
              <Text fontSize="lg" color="#1E1B4B">
                Pruébalo en Sepolia con ETH de un faucet antes de pasar a Mainnet.
              </Text>
            </Box>
            <Flex gap={3} wrap="wrap">
              <Button asChild size="lg" borderRadius="lg" bg="#0B1020" color="white" _hover={{ bg: "#1E2640" }}>
                <RouterLink to="/dashboard">Probar la tienda demo</RouterLink>
              </Button>
              <Button asChild size="lg" borderRadius="lg" variant="outline" borderColor="#0B1020" color="#0B1020" _hover={{ bg: "rgba(11,16,32,0.08)" }}>
                <RouterLink to="/company/company-login">Acceso empresa</RouterLink>
              </Button>
            </Flex>
          </Flex>
        </Box>
      </Box>

      <Footer />
    </Box>
  );
}
