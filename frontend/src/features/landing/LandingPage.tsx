// LandingPage.tsx: página de presentación de EasyCryptoBuy para tiendas online
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Flex, Heading, HStack, Link, SimpleGrid, Text, VStack } from "@chakra-ui/react";
import { IconType } from "react-icons";
import {
  FaBoxes, FaChartLine, FaCheck, FaClock, FaCoins, FaFileInvoice, FaKey,
  FaShoppingCart, FaTags, FaThLarge, FaUsers,
} from "react-icons/fa";
import { Logo } from "@/shared/components/Logo";
import { ColorModeButton } from "@/shared/components/ui/color-mode";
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
  { icon: FaCoins, title: "Pagos con criptomonedas", body: "ETH, USDT, USDC y otros tokens ERC-20." },
  { icon: FaClock, title: "Su propio panel", body: "Historial de pedidos y transacciones en un solo sitio." },
  { icon: FaKey, title: "Acceso con su wallet", body: "Autenticación mediante firma criptográfica." },
];

const STEPS = [
  { title: "Conecta tu wallet", body: "MetaMask o cualquier wallet compatible, en Mainnet o Sepolia." },
  { title: "Firma para entrar", body: "Una firma criptográfica verifica tu identidad. Sin contraseñas que robar." },
  { title: "Llena tu carrito", body: "El carrito se guarda entre sesiones: vuelve cuando quieras." },
  { title: "Paga on-chain", body: "El smart contract registra el pago y el pedido se confirma al validarse la transacción." },
];

const SECURITY = [
  { title: "JWT con refresh", body: "Sesiones cortas que se renuevan solas." },
  { title: "Firma criptográfica", body: "La wallet es la identidad del cliente." },
  { title: "Rate limiting", body: "Freno a los ataques de fuerza bruta." },
  { title: "Validación on-chain", body: "Nada se confirma sin la transacción." },
  { title: "Anti-XSS", body: "Entradas saneadas en cliente y servidor." },
  { title: "CORS estricto", body: "Solo orígenes autorizados hablan con la API." },
];

const TOKENS = [
  { sym: "ETH", name: "Ether" },
  { sym: "USDT", name: "Tether" },
  { sym: "USDC", name: "USD Coin" },
];

// Carrito de ejemplo con productos de la tienda demo
const DEMO_CART = [
  { name: "Taladro Percutor Inalámbrico 18 V", qty: 1, price: 79.9 },
  { name: "Linterna LED Recargable", qty: 1, price: 16.75 },
  { name: "Cinta de Teflón (Pack de 5)", qty: 2, price: 2.4 },
];

const formatUSD = (value: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" }).format(value);

const CONTRACT_SNIPPET = `function processPayment(uint256 txId, uint256 nonce)
  external payable {
  require(!usedNonces[nonce], "Nonce already used");
  usedNonces[nonce] = true;
  emit PaymentReceived(msg.sender, msg.value, txId);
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
      p={7}
      borderRadius="20px"
      borderWidth="1px"
      borderColor="var(--card-border-color)"
      bg="bg.panel"
      boxShadow={{ base: "0 24px 60px rgba(20, 26, 46, 0.12)", _dark: "0 30px 80px rgba(0, 0, 0, 0.45)" }}
    >
      <VStack align="stretch" gap={5}>
        <Flex justify="space-between" align="center">
          <Heading as="h3" fontSize="lg" fontWeight="600">Carrito de ejemplo</Heading>
          <Text fontFamily="mono" fontSize="sm" color="fg.muted">0x71C…9A3f</Text>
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
        <Flex as="nav" bg="transparent" borderBottom="none" maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX} py={3} align="center" justify="space-between" gap={4} wrap="wrap">
          <RouterLink to="/" aria-label="EasyCryptoBuy, inicio">
            <Logo />
          </RouterLink>
          <HStack gap={{ base: 3, md: 6 }} fontSize="sm" wrap="wrap">
            <HStack gap={6} display={{ base: "none", md: "flex" }} color="fg.muted">
              <Link href="#tiendas" _hover={{ color: "fg" }}>Para tiendas</Link>
              <Link href="#como" _hover={{ color: "fg" }}>Cómo funciona</Link>
              <Link href="#funciones" _hover={{ color: "fg" }}>Funciones</Link>
              <Link href="#seguridad" _hover={{ color: "fg" }}>Seguridad</Link>
            </HStack>
            <ColorModeButton />
            <Button asChild borderRadius="lg">
              <RouterLink to="/dashboard">Probar la tienda demo</RouterLink>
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
            Una plataforma de e-commerce lista para cualquier tienda: subes tu catálogo y tus clientes pagan con ETH,
            USDT, USDC u otros tokens ERC-20 desde su wallet. Cada pago se verifica on-chain y llega a tu panel con su
            factura en PDF.
          </Text>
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
          <CheckoutCard />
        </Flex>
      </Flex>

      {/* Para cualquier tienda */}
      <Section id="tiendas">
        <VStack align="stretch" gap={12}>
          <SectionTitle
            eyebrow="Para cualquier tienda"
            title="Tú pones los productos. La plataforma se encarga del cobro."
            body="EasyCryptoBuy no está pensada para un sector concreto: sirve igual para una ferretería, una tienda de moda o una de productos digitales."
          />
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={5}>
            <Panel>
              <Heading as="h3" fontSize="lg" fontWeight="600" mb={2}>Tu catálogo, tus reglas</Heading>
              <Text color="fg.muted" fontSize="sm">Productos con categorías, imágenes y stock, gestionados desde tu panel de empresa.</Text>
            </Panel>
            <Panel>
              <Heading as="h3" fontSize="lg" fontWeight="600" mb={2}>Precios en USD, cobro en cripto</Heading>
              <Text color="fg.muted" fontSize="sm">Fijas el precio en dólares y se convierte al token que elija el cliente al pagar.</Text>
            </Panel>
            <Panel>
              <Heading as="h3" fontSize="lg" fontWeight="600" mb={2}>Sin intermediarios</Heading>
              <Text color="fg.muted" fontSize="sm">El pago va al smart contract y queda registrado on-chain, sin pasarelas de terceros.</Text>
            </Panel>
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
            <HStack role="group" aria-label="Elegir público" p={1} gap={1} borderWidth="1px" borderColor="var(--card-border-color)" borderRadius="xl" bg="bg.panel">
              <Button
                variant={audience === "store" ? "solid" : "ghost"}
                aria-pressed={audience === "store"}
                onClick={() => setAudience("store")}
                borderRadius="lg"
              >
                Para tu tienda
              </Button>
              <Button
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
        <Flex gap={{ base: 10, lg: 14 }} direction={{ base: "column", lg: "row" }} align="flex-start">
          <VStack align="stretch" gap={6} flex="1" minW={0}>
            <SectionTitle
              eyebrow="Seguridad"
              title="Cada pago, comprobado en la cadena."
              body="El contrato rechaza nonces repetidos y el backend no confirma un pedido hasta validar la transacción on-chain."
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
        <VStack gap={10}>
          <SectionTitle
            center
            eyebrow="Tokens y redes"
            title="Tus clientes pagan con lo que ya tienen en su wallet."
            body="El precio en USD se convierte al token elegido en el momento del pago."
          />
          <Flex wrap="wrap" justify="center" gap={4}>
            {TOKENS.map((t) => (
              <Box key={t.sym} minW="150px" px={7} py={5} borderWidth="1px" borderColor="var(--card-border-color)" borderRadius="16px" textAlign="left">
                <Text fontFamily="heading" fontSize="2xl" fontWeight="700">{t.sym}</Text>
                <Text fontSize="sm" color="fg.muted">{t.name}</Text>
              </Box>
            ))}
            <Box minW="150px" px={7} py={5} borderWidth="1px" borderStyle="dashed" borderColor="var(--border-color)" borderRadius="16px" textAlign="left">
              <Text fontFamily="heading" fontSize="2xl" fontWeight="700" color="brand.fg">ERC-20</Text>
              <Text fontSize="sm" color="fg.muted">y otros tokens</Text>
            </Box>
          </Flex>
          <Text fontFamily="mono" fontSize="sm" color="fg.muted" textAlign="center">
            React · Chakra UI · Wagmi + Viem · Django REST · PostgreSQL · Web3.py · Solidity
          </Text>
        </VStack>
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

      {/* Pie */}
      <Box as="footer" {...SECTION_BORDER}>
        <Flex maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX} py={8} gap={4} justify="space-between" wrap="wrap" fontSize="sm" color="fg.muted">
          <Text>© {new Date().getFullYear()} EasyCryptoBuy · Proyecto personal de pagos en cripto para e-commerce</Text>
          <HStack gap={6} wrap="wrap">
            <Link href="#tiendas">Para tiendas</Link>
            <Link href="#como">Cómo funciona</Link>
            <Link href="#seguridad">Seguridad</Link>
          </HStack>
        </Flex>
      </Box>
    </Box>
  );
}
