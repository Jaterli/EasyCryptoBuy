// Páginas legales: Aviso Legal, Política de Privacidad y Política de Cookies
import { useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Heading, Link, List, Table, Text, VStack } from "@chakra-ui/react";
import { LEGAL, LEGAL_ROUTES } from "./legalInfo";

function LegalLayout({ eyebrow, title, intro, children }: {
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} | EasyCryptoBuy`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <Box as="article" maxW="820px" py={{ base: 4, md: 8 }}>
      <VStack align="flex-start" gap={3} mb={10}>
        <Text fontFamily="mono" fontSize="xs" letterSpacing="0.08em" textTransform="uppercase" color="brand.fg">
          {eyebrow}
        </Text>
        <Heading as="h1" fontSize={{ base: "3xl", md: "4xl" }} lineHeight="1.1">{title}</Heading>
        <Text color="fg.muted" fontSize="lg">{intro}</Text>
        <Text fontFamily="mono" fontSize="xs" color="fg.muted">Última actualización: {LEGAL.lastUpdated}</Text>
      </VStack>
      <VStack align="stretch" gap={9} lineHeight="1.7">
        {children}
      </VStack>
    </Box>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box as="section">
      <Heading as="h2" fontSize="xl" fontWeight="600" mb={3}>{title}</Heading>
      <VStack align="stretch" gap={3} color="fg">
        {children}
      </VStack>
    </Box>
  );
}

function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <List.Root ps={5} gap={1.5}>
      {items.map((item, i) => <List.Item key={i}>{item}</List.Item>)}
    </List.Root>
  );
}

function Mail() {
  return <Link href={`mailto:${LEGAL.email}`} color="brand.fg">{LEGAL.email}</Link>;
}

function InternalLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link asChild color="brand.fg">
      <RouterLink to={to}>{children}</RouterLink>
    </Link>
  );
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} target="_blank" rel="noopener noreferrer" color="brand.fg">{children}</Link>;
}

/* ---------------------------------------------------------------- Aviso legal */

export function LegalNoticePage() {
  return (
    <LegalLayout
      eyebrow="Información legal"
      title="Aviso Legal"
      intro="En cumplimiento de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa de los datos identificativos del titular de esta plataforma."
    >
      <Section title="1. Titular de la plataforma">
        <Text>En cumplimiento del artículo 10 de la LSSI-CE, se informa de los siguientes datos:</Text>
        <Bullets items={[
          <><b>Titular:</b> {LEGAL.owner} ({LEGAL.brand})</>,
          <><b>Dominio:</b> {LEGAL.domain}</>,
          <><b>Domicilio:</b> {LEGAL.city}</>,
          <><b>Correo electrónico:</b> <Mail /></>,
          <><b>Sitio web del desarrollador:</b> <External href={LEGAL.website}>{LEGAL.websiteLabel}</External></>,
        ]} />
        <Text>
          <b>Finalidad:</b> EasyCryptoBuy es un proyecto personal que demuestra cómo integrar pagos con
          criptomonedas en una tienda online. La tienda que se muestra es una tienda de demostración con
          productos de ejemplo; se recomienda utilizar la red de pruebas Sepolia para probar los pagos.
        </Text>
      </Section>

      <Section title="2. Condiciones de uso">
        <Text>
          El acceso y uso de esta plataforma atribuye la condición de usuario e implica la aceptación plena y sin
          reservas de las condiciones aquí publicadas. El usuario se compromete a hacer un uso adecuado de los
          contenidos y servicios, absteniéndose de emplearlos para actividades ilícitas o contrarias a la buena fe
          y al orden público.
        </Text>
      </Section>

      <Section title="3. Pagos con criptomonedas">
        <Text>
          Los pagos se realizan directamente desde la wallet del usuario mediante un smart contract en la red
          Ethereum. Las transacciones en blockchain son públicas e irreversibles una vez confirmadas. El usuario es
          el único responsable de la custodia de su wallet y de sus claves privadas, y de comprobar la red, el
          token y el importe antes de firmar cada transacción.
        </Text>
        <Text>
          El titular no custodia fondos de los usuarios ni tiene acceso a sus claves privadas, y no se hace
          responsable de pérdidas derivadas de errores del usuario, de la volatilidad del precio de los tokens o
          del funcionamiento de la red blockchain y de los servicios de terceros (wallets, nodos RPC).
        </Text>
      </Section>

      <Section title="4. Propiedad intelectual e industrial">
        <Text>
          Todos los contenidos de esta plataforma (textos, imágenes, diseño, código fuente, etc.) son titularidad
          de {LEGAL.owner} o de terceros que han autorizado su uso, y están protegidos por los derechos de
          propiedad intelectual e industrial. Queda prohibida su reproducción, distribución o transformación sin
          autorización expresa.
        </Text>
      </Section>

      <Section title="5. Exclusión de responsabilidad">
        <Text>
          El titular no se hace responsable del mal uso que se realice de los contenidos de esta plataforma, ni de
          los daños o perjuicios derivados de dicho uso. Asimismo, no garantiza la disponibilidad continua e
          ininterrumpida del servicio, aunque adoptará las medidas razonables para evitarlo.
        </Text>
      </Section>

      <Section title="6. Legislación aplicable y jurisdicción">
        <Text>
          Las presentes condiciones se rigen por la legislación española. Para cualquier controversia que pudiera
          derivarse del acceso o uso de esta plataforma, las partes se someten a los juzgados y tribunales de
          Madrid.
        </Text>
        <Text>
          Consulta también la <InternalLink to={LEGAL_ROUTES.privacy}>Política de Privacidad</InternalLink> y
          la <InternalLink to={LEGAL_ROUTES.cookies}>Política de Cookies</InternalLink>.
        </Text>
      </Section>
    </LegalLayout>
  );
}

/* -------------------------------------------------------- Política de privacidad */

export function PrivacyPolicyPage() {
  return (
    <LegalLayout
      eyebrow="Protección de datos"
      title="Política de Privacidad"
      intro="Información sobre el tratamiento de tus datos personales conforme al Reglamento General de Protección de Datos (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD)."
    >
      <Section title="1. Responsable del tratamiento">
        <Bullets items={[
          <><b>Responsable:</b> {LEGAL.owner} ({LEGAL.brand})</>,
          <><b>Domicilio:</b> {LEGAL.city}</>,
          <><b>Correo electrónico:</b> <Mail /></>,
        ]} />
      </Section>

      <Section title="2. Datos que tratamos">
        <Bullets items={[
          <><b>Dirección de wallet:</b> la dirección pública con la que te conectas e identificas en la plataforma.</>,
          <><b>Datos de perfil:</b> nombre y correo electrónico al registrar tu wallet y, de forma opcional, dirección postal, teléfono y fecha de nacimiento.</>,
          <><b>Datos de compra:</b> productos, importes, token utilizado, hash de la transacción y estado de cada pedido.</>,
          <><b>Datos de acceso de empresa:</b> nombre de usuario y contraseña de las cuentas que gestionan la tienda.</>,
          <><b>Datos técnicos:</b> dirección IP y datos de las peticiones, para la seguridad del servicio (por ejemplo, limitar intentos de acceso).</>,
        ]} />
        <Text>La autenticación se hace firmando un mensaje con tu wallet: nunca se solicitan ni almacenan claves privadas.</Text>
      </Section>

      <Section title="3. Finalidad y legitimación">
        <Bullets items={[
          <><b>Gestionar tu cuenta, tus pedidos y sus facturas</b>, y mostrarte tu historial de compras. Base jurídica: ejecución de la relación que solicitas (art. 6.1.b RGPD).</>,
          <><b>Datos opcionales del perfil</b>, para completar tus pedidos. Base jurídica: tu consentimiento al facilitarlos (art. 6.1.a RGPD), que puedes retirar en cualquier momento.</>,
          <><b>Seguridad y prevención de abusos.</b> Base jurídica: interés legítimo (art. 6.1.f RGPD).</>,
        ]} />
        <Text>
          <b>Conservación:</b> los datos se conservan mientras mantengas tu cuenta y, después, bloqueados durante los
          plazos de prescripción de posibles responsabilidades legales.
        </Text>
      </Section>

      <Section title="4. Datos en la blockchain">
        <Text>
          Los pagos se registran en la red pública de Ethereum. La dirección de tu wallet, el importe y la fecha de
          cada transacción quedan visibles de forma pública y permanente en la blockchain y no pueden modificarse ni
          eliminarse, ni por el titular ni por nadie. La plataforma no publica en la blockchain tu nombre ni el resto
          de datos de tu perfil.
        </Text>
      </Section>

      <Section title="5. Destinatarios y servicios de terceros">
        <Text>No se ceden datos a terceros salvo obligación legal. Para funcionar, la plataforma se comunica con:</Text>
        <Bullets items={[
          <><b>Nodos RPC de Ethereum</b> (por ejemplo, <External href="https://www.publicnode.com/">PublicNode</External>), para leer la red y enviar las transacciones. Reciben tu dirección IP y los datos de la transacción.</>,
          <><b>CoinGecko</b>, para consultar el precio de los tokens. Tu navegador le envía la petición, por lo que recibe tu dirección IP; no se le envía ningún dato personal.</>,
          <><b>Tu wallet</b> (por ejemplo, MetaMask), que gestionas tú y se rige por su propia política de privacidad.</>,
        ]} />
        <Text>
          Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo, al amparo de las
          Cláusulas Contractuales Tipo de la Comisión Europea u otras garantías adecuadas.
        </Text>
      </Section>

      <Section title="6. Tus derechos">
        <Text>Tienes derecho a:</Text>
        <Bullets items={[
          "Acceder a tus datos personales.",
          "Solicitar la rectificación de datos inexactos.",
          "Solicitar la supresión de tus datos (salvo los registrados en la blockchain, que no pueden eliminarse).",
          "Solicitar la limitación del tratamiento.",
          "Oponerte al tratamiento.",
          "Solicitar la portabilidad de tus datos.",
        ]} />
        <Text>Puedes ejercerlos escribiendo a <Mail />. Puedes editar los datos de tu perfil en cualquier momento desde la sección Perfil.</Text>
        <Text>
          Si consideras que el tratamiento no se ajusta a la normativa, puedes presentar una reclamación ante la
          Agencia Española de Protección de Datos en <External href="https://www.aepd.es">www.aepd.es</External>.
        </Text>
      </Section>
    </LegalLayout>
  );
}

/* ---------------------------------------------------------- Política de cookies */

const STORAGE_ITEMS = [
  { key: "theme", purpose: "Recordar el tema visual elegido (claro/oscuro)" },
  { key: "shopping_cart", purpose: "Guardar el contenido de tu carrito entre visitas" },
  { key: "userToken, userRefreshToken", purpose: "Mantener tu sesión iniciada tras firmar con tu wallet" },
  { key: "companyToken, companyRefreshToken, companyUsername", purpose: "Mantener la sesión de las cuentas de empresa" },
  { key: "token_prices_cache", purpose: "Guardar temporalmente el precio de los tokens para no consultarlo en cada visita" },
  { key: "wagmi.*", purpose: "Recordar la conexión con tu wallet" },
];

export function CookiesPolicyPage() {
  return (
    <LegalLayout
      eyebrow="Cookies y almacenamiento"
      title="Política de Cookies"
      intro="Información sobre el uso de cookies y tecnologías de almacenamiento local en esta plataforma."
    >
      <Section title="1. ¿Qué son las cookies?">
        <Text>
          Las cookies son pequeños archivos de texto que los sitios web almacenan en tu navegador para recordar
          información sobre tu visita. El almacenamiento local (localStorage) es una tecnología similar que guarda
          datos en tu navegador.
        </Text>
      </Section>

      <Section title="2. Qué utiliza esta plataforma">
        <Text><b>Esta plataforma no utiliza cookies de seguimiento, publicidad ni analíticas.</b></Text>
        <Text>
          Sí utiliza el almacenamiento local de tu navegador para que la tienda funcione. Son datos propios, no se
          comparten con terceros y son estrictamente necesarios o elegidos por ti, por lo que están exentos de
          consentimiento según el artículo 22.2 de la LSSI:
        </Text>
        <Box overflowX="auto" borderWidth="1px" borderColor="var(--card-border-color)" borderRadius="12px">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Clave</Table.ColumnHeader>
                <Table.ColumnHeader>Finalidad</Table.ColumnHeader>
                <Table.ColumnHeader>Duración</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {STORAGE_ITEMS.map((item) => (
                <Table.Row key={item.key}>
                  <Table.Cell fontFamily="mono" fontSize="xs">{item.key}</Table.Cell>
                  <Table.Cell>{item.purpose}</Table.Cell>
                  <Table.Cell whiteSpace="nowrap">Hasta que la borres</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Box>
        <Text>
          El panel de administración interno usa además cookies técnicas de sesión y seguridad (CSRF), solo para el
          personal que lo gestiona.
        </Text>
      </Section>

      <Section title="3. Cómo gestionar o eliminar estos datos">
        <Text>
          Puedes borrar las cookies y el almacenamiento local desde los ajustes de tu navegador. Ten en cuenta que,
          si lo haces, se cerrará tu sesión y se vaciará tu carrito.
        </Text>
        <Bullets items={[
          <External href="https://support.google.com/chrome/answer/95647">Google Chrome</External>,
          <External href="https://support.mozilla.org/es/kb/Borrar%20cookies">Mozilla Firefox</External>,
          <External href="https://support.apple.com/es-es/guide/safari/sfri11471/mac">Safari</External>,
          <External href="https://support.microsoft.com/es-es/microsoft-edge/eliminar-las-cookies-en-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09">Microsoft Edge</External>,
        ]} />
      </Section>

      <Section title="4. Actualizaciones de esta política">
        <Text>
          Esta política puede actualizarse para adaptarse a cambios normativos o técnicos. La fecha de última
          actualización se indica al inicio del documento. Consulta también la{" "}
          <InternalLink to={LEGAL_ROUTES.privacy}>Política de Privacidad</InternalLink>.
        </Text>
      </Section>
    </LegalLayout>
  );
}
