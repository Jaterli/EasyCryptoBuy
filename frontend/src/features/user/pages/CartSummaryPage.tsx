// CartSummaryPage.tsx
import { Box, Heading, Text, Button, SimpleGrid, Flex, Stack, Card, VStack } from "@chakra-ui/react";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaShoppingCart } from "react-icons/fa";
import { RiDeleteBin3Line } from "react-icons/ri";
import { GrTransaction } from "react-icons/gr";
import { ProductCard } from "../components/ProductCard";

const formatUSD = (value: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" }).format(value);

export const CartSummaryPage = () => {
  const { cart, clearCart } = useCart();
  const navigate = useNavigate();

  const totalUSD = cart.reduce(
    (acc, item) => acc + item.product.amount_usd * item.quantity,
    0
  );
  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  if (cart.length === 0) {
    return (
      <Box p={{ base: 4, md: 6 }} maxW="640px" mx="auto">
        <VStack
          gap={4}
          textAlign="center"
          py={16}
          px={6}
          borderWidth="1px"
          borderStyle="dashed"
          borderColor="var(--border-color)"
          borderRadius="16px"
        >
          <Flex w="56px" h="56px" align="center" justify="center" borderRadius="full" bg="brand.subtle" color="brand.fg">
            <FaShoppingCart size={22} />
          </Flex>
          <Heading as="h1" size="xl">Tu carrito está vacío</Heading>
          <Text color="fg.muted">Añade productos del catálogo para pagarlos con cripto.</Text>
          <Button onClick={() => navigate("/products-catalog")}>Explorar productos</Button>
        </VStack>
      </Box>
    );
  }

  return (
    <Box p={{ base: 4, md: 6 }} maxW="1400px" mx="auto">
      <Flex justify="space-between" align="flex-end" wrap="wrap" gap={4} mb={8}>
        <Box>
          <Heading as="h1" fontSize={{ base: "3xl", md: "4xl" }} mb={2}>Carrito</Heading>
          <Text color="fg.muted">
            {totalItems} {totalItems === 1 ? "artículo" : "artículos"}
          </Text>
        </Box>
        <Button variant="ghost" onClick={() => navigate("/products-catalog")}>
          <FaArrowLeft /> Seguir comprando
        </Button>
      </Flex>

      <Flex direction={{ base: "column", lg: "row" }} gap={8} align="flex-start">
        <SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} gap={6} flex="1" w="full">
          {cart.map((item) => (
            <ProductCard
              key={item.product.id}
              product={item.product}
              variant="summary"
            />
          ))}
        </SimpleGrid>

        <Card.Root w={{ base: "full", lg: "340px" }} flexShrink={0} position={{ lg: "sticky" }} top={{ lg: "96px" }}>
          <Card.Body p={6} gap={4}>
            <Heading size="md">Resumen del pedido</Heading>
            <Stack gap={2} fontSize="sm">
              {cart.map((item) => (
                <Flex key={item.product.id} justify="space-between" gap={3}>
                  <Text color="fg.muted" lineClamp={1}>
                    {item.product.name} × {item.quantity}
                  </Text>
                  <Text flexShrink={0}>{formatUSD(item.product.amount_usd * item.quantity)}</Text>
                </Flex>
              ))}
            </Stack>
            <Flex justify="space-between" align="baseline" pt={4} borderTopWidth="1px" borderColor="var(--separator)">
              <Text fontWeight="600">Total</Text>
              <Text fontSize="2xl" fontWeight="700" fontFamily="heading">{formatUSD(totalUSD)}</Text>
            </Flex>
            <Text fontSize="xs" color="fg.muted">
              El importe se convierte al token que elijas en el siguiente paso.
            </Text>
            <Button size="lg" onClick={() => navigate("/payment")}>
              <GrTransaction />
              Proceder al pago
            </Button>
            <Button variant="ghost" colorPalette="red" onClick={clearCart}>
              <RiDeleteBin3Line />
              Vaciar carrito
            </Button>
          </Card.Body>
        </Card.Root>
      </Flex>
    </Box>
  );
};
