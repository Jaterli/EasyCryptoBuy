import { useEffect, useState } from "react";
import { Box, Text, Button, Heading, Spinner, Stack, HStack, VStack, Icon, Badge, Card, SimpleGrid, IconButton, Flex, Alert } from "@chakra-ui/react";
import { toaster } from "@/shared/components/ui/toaster";
import { useNavigate } from "react-router-dom";
import { FaEthereum, FaWallet, FaHistory, FaCopy, FaShoppingCart, FaArrowRight, FaShieldAlt } from "react-icons/fa";
import { authUserAPI } from "../services/userApi";
import { useWallet } from "@/features/user/hooks/useWallet";
import { Transaction } from "@/shared/types/types";
import TransactionData from "../components/TransactionData";
import TruncateAddress from "@/shared/components/TruncatedAddress";

export default function Home() {
  const { address, isConnected, isWalletRegistered, isAuthenticated, authenticate } = useWallet();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSign = async () => {
    if (address){
      await authenticate();
      setLoading(false);  
    }
  };

  useEffect(() => {
    if (address && isAuthenticated) {
      setLoading(true);
      authUserAPI.getTransactionsByWallet(address)
        .then(response => {
          setTransactions(response.data.transactions);
        })
        .catch((err) => {
          console.error("Error fetching transactions:", err);
          setError(err instanceof Error ? err.message : "Error al cargar transacciones");
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [address, isAuthenticated]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toaster.create({ title: "Dirección copiada", type: "success", duration: 2000});    
  };

  const tokens = ["ETH", "USDC", "USDT", "LINK"];

  return (
    <Box px={{ base: 4, md: 6 }} py={{ base: 2, md: 4 }} maxW="1200px" mx="auto">
      <VStack gap={{ base: 8, md: 10 }} align="stretch">
        {/* Hero */}
        <Flex
          direction={{ base: "column", lg: "row" }}
          gap={{ base: 8, lg: 12 }}
          align={{ base: "stretch", lg: "center" }}
          py={{ base: 6, md: 10 }}
        >
          <VStack align="flex-start" gap={5} flex="1.2" minW={0}>
            <HStack
              gap={2}
              px={3}
              py={1}
              borderRadius="full"
              borderWidth="1px"
              borderColor="var(--card-border-color)"
              fontFamily="mono"
              fontSize="xs"
              color="brand.fg"
            >
              <Box w="8px" h="8px" borderRadius="full" bg="green.400" />
              Ethereum Mainnet · Sepolia Testnet
            </HStack>
            <Heading as="h1" fontSize={{ base: "4xl", md: "5xl" }} lineHeight="1.08" fontWeight="700">
              Compra online y paga con tu wallet
            </Heading>
            <Text fontSize={{ base: "md", md: "lg" }} color="fg.muted" maxW="560px">
              Elige productos, paga con criptomonedas desde tu wallet y sigue cada transacción
              verificada on-chain, de forma segura y sin intermediarios.
            </Text>
            <Flex gap={3} wrap="wrap">
              <Button size="lg" borderRadius="lg" onClick={() => navigate("/products-catalog")}>
                <FaShoppingCart /> Ver catálogo
              </Button>
              {isConnected && (
                <Button size="lg" borderRadius="lg" variant="outline" onClick={() => navigate("/purchase-history")}>
                  <FaHistory /> Mis compras
                </Button>
              )}
            </Flex>
          </VStack>

          {/* Wallet card */}
          <Card.Root flex="1" minW={0}>
            <Card.Body gap={5} p={{ base: 5, md: 7 }}>
              <Flex justify="space-between" align="center" gap={3}>
                <HStack gap={3}>
                  <Flex w="40px" h="40px" align="center" justify="center" borderRadius="lg" bg="brand.subtle" color="brand.fg">
                    <Icon as={FaWallet} />
                  </Flex>
                  <Heading size="md">Tu wallet</Heading>
                </HStack>
                <Badge
                  colorPalette={isConnected && address ? "green" : "gray"}
                  variant="subtle"
                  px={2.5}
                  py={1}
                  borderRadius="full"
                >
                  {isConnected && address ? "Conectada" : "Desconectada"}
                </Badge>
              </Flex>

              {isConnected && address ? (
                <VStack align="stretch" gap={4}>
                  <Box>
                    <Text fontSize="sm" color="fg.muted" mb={1}>Dirección</Text>
                    <HStack gap={1} fontFamily="mono" fontSize="md">
                      <TruncateAddress address={address} />
                      <IconButton
                        aria-label="Copiar dirección"
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(address)}
                      >
                        <FaCopy />
                      </IconButton>
                    </HStack>
                  </Box>
                  {!isWalletRegistered ? (
                    <Box p={4} borderRadius="lg" bg="brand.subtle">
                      <Text fontSize="sm" mb={3}>
                        Esta wallet todavía no está registrada. Regístrala para poder comprar.
                      </Text>
                      <Button size="sm" onClick={() => navigate("/register-wallet")}>
                        Registrar wallet <FaArrowRight />
                      </Button>
                    </Box>
                  ) : (
                    <HStack gap={2} fontSize="sm" color="var(--success-color)">
                      <FaShieldAlt />
                      <Text>Wallet registrada y lista para pagar</Text>
                    </HStack>
                  )}
                </VStack>
              ) : (
                <Text color="fg.muted">
                  Conecta tu wallet desde la barra superior para ver tu estado y tus compras.
                </Text>
              )}

              <Box pt={4} borderTopWidth="1px" borderColor="var(--separator)">
                <Text fontSize="sm" color="fg.muted" mb={2}>Tokens aceptados</Text>
                <Flex wrap="wrap" gap={2}>
                  {tokens.map((t) => (
                    <Badge key={t} variant="outline" px={2.5} py={1} borderRadius="md" fontFamily="mono">
                      {t}
                    </Badge>
                  ))}
                </Flex>
              </Box>
            </Card.Body>
          </Card.Root>
        </Flex>

        {/* Accesos */}
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
          <Card.Root
            transition="transform 0.2s, border-color 0.2s"
            _hover={{ transform: "translateY(-2px)", borderColor: "var(--accent-color) !important" }}
          >
            <Card.Body gap={3} p={6}>
              <Flex w="44px" h="44px" align="center" justify="center" borderRadius="lg" bg="brand.subtle" color="brand.fg">
                <Icon as={FaShoppingCart} />
              </Flex>
              <Heading size="md">Explorar productos</Heading>
              <Text color="fg.muted">
                Descubre el catálogo de la tienda: todos los productos se pueden pagar con criptomonedas.
              </Text>
            </Card.Body>
            <Card.Footer px={6} pb={6}>
              <Button w="full" onClick={() => navigate("/products-catalog")}>
                Ver catálogo <FaArrowRight />
              </Button>
            </Card.Footer>
          </Card.Root>

          <Card.Root
            transition="transform 0.2s, border-color 0.2s"
            _hover={{ transform: "translateY(-2px)", borderColor: "var(--accent-color) !important" }}
          >
            <Card.Body gap={3} p={6}>
              <Flex w="44px" h="44px" align="center" justify="center" borderRadius="lg" bg="brand.subtle" color="brand.fg">
                <Icon as={FaEthereum} />
              </Flex>
              <Heading size="md">Pagos con criptomonedas</Heading>
              <Text color="fg.muted">
                Paga en ETH, USDC, USDT o LINK directamente desde tu wallet. El precio se convierte al token al pagar.
              </Text>
            </Card.Body>
            <Card.Footer px={6} pb={6}>
              <Button w="full" variant="outline" onClick={() => navigate("/payment")}>
                Ir al pago <FaArrowRight />
              </Button>
            </Card.Footer>
          </Card.Root>
        </SimpleGrid>

        {/* Últimas compras */}
        {isConnected && (
          <Card.Root>
            <Card.Header px={6} pt={6}>
              <Flex justify="space-between" align="center" gap={3} wrap="wrap">
                <HStack gap={3}>
                  <Icon as={FaHistory} color="brand.fg" />
                  <Heading size="md">Tus últimas compras</Heading>
                </HStack>
                {isAuthenticated && transactions.length > 0 && (
                  <Button size="sm" variant="ghost" onClick={() => navigate("/purchase-history")}>
                    Ver todo <FaArrowRight />
                  </Button>
                )}
              </Flex>
            </Card.Header>
            <Card.Body px={6} pb={6}>
              {isWalletRegistered && !isAuthenticated ? (
                <VStack textAlign="center" py={4} gap={4}>
                  <Text color="fg.muted">Firma con tu wallet para ver tus compras.</Text>
                  <Button onClick={handleSign}>Firmar y continuar</Button>
                </VStack>
              ) : loading ? (
                <Stack align="center" py={10}>
                  <Spinner size="xl" color="brand.solid" />
                  <Text color="fg.muted">Cargando transacciones...</Text>
                </Stack>
              ) : error ? (
                <Alert.Root status="error">
                  <Alert.Indicator />
                  <Alert.Title>{error}</Alert.Title>
                </Alert.Root>
              ) : transactions.length > 0 ? (
                <Stack gap={4}>
                  {[...transactions]
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .slice(0, 5)
                    .map((tx) => (
                      <TransactionData key={tx.id} tx={tx} />
                    ))}
                </Stack>
              ) : (
                <VStack textAlign="center" py={6} gap={3}>
                  <Text color="fg.muted">Todavía no has hecho ninguna compra.</Text>
                  <Button size="sm" variant="outline" onClick={() => navigate("/products-catalog")}>
                    Empezar a comprar
                  </Button>
                </VStack>
              )}
            </Card.Body>
          </Card.Root>
        )}
      </VStack>
    </Box>
  );
}
