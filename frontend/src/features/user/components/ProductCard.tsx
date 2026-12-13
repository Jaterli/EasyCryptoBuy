// components/ProductCard.tsx
import { Card, Button, Text, Image, Flex, Badge, Box, HStack, IconButton } from "@chakra-ui/react";
import { FaBoxOpen, FaCartPlus, FaMinus, FaPlus, FaTrashAlt } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { Product } from "@/shared/types/types";

interface ProductCardProps {
  product: Product;
  variant?: 'catalog' | 'summary';
}

const formatUSD = (value: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "USD" }).format(value);

const ProductImage = ({ product, height }: { product: Product; height: string }) =>
  product.image ? (
    <Image src={product.image} alt={product.name} h={height} w="100%" objectFit="cover" />
  ) : (
    <Flex h={height} w="100%" align="center" justify="center" bg="bg.subtle" color="fg.muted" direction="column" gap={2}>
      <FaBoxOpen size={32} aria-hidden="true" />
      <Text fontSize="xs">Sin imagen</Text>
    </Flex>
  );

export const ProductCard = ({ product, variant = 'catalog' }: ProductCardProps) => {
  const { cart, addToCart, removeFromCart, updateQuantity } = useCart();
  const cartItem = cart.find(item => item.product.id === product.id);
  const currentQty = cartItem?.quantity || 0;
  const available = product.stock_quantity - currentQty;

  const handleAddToCart = () => {
    addToCart(product);
  };

  const handleUpdateQuantity = async (newQuantity: number) => {
    if (newQuantity < 1) {
      await removeFromCart(product.id);
    } else if (newQuantity <= product.stock_quantity) {
      await updateQuantity(product.id, newQuantity);
    }
  };

  if (variant === 'summary') {
    return (
      <Card.Root overflow="hidden" h="100%">
        <ProductImage product={product} height="160px" />

        <Card.Body gap={3} p={5}>
          <Box>
            <Card.Title fontSize="md" lineClamp={1}>{product.name}</Card.Title>
            <Text fontSize="sm" color="fg.muted">{formatUSD(product.amount_usd)} / ud.</Text>
          </Box>

          <Flex justify="space-between" align="center">
            <HStack gap={1} borderWidth="1px" borderColor="var(--card-border-color)" borderRadius="lg" p={1}>
              <IconButton
                aria-label="Quitar una unidad"
                size="sm"
                variant="ghost"
                onClick={() => handleUpdateQuantity(currentQty - 1)}
                disabled={currentQty <= 1}
              >
                <FaMinus />
              </IconButton>
              <Text minW="28px" textAlign="center" fontWeight="600" aria-live="polite">{currentQty}</Text>
              <IconButton
                aria-label="Añadir una unidad"
                size="sm"
                variant="ghost"
                onClick={() => handleUpdateQuantity(currentQty + 1)}
                disabled={currentQty >= product.stock_quantity}
              >
                <FaPlus />
              </IconButton>
            </HStack>
            <Text fontWeight="700" fontSize="lg" fontFamily="heading">
              {formatUSD(product.amount_usd * currentQty)}
            </Text>
          </Flex>

          {available < 3 && (
            <Badge colorPalette="orange" variant="subtle" alignSelf="flex-start">
              {available === 0 ? "No quedan más unidades" : `Solo quedan ${available}`}
            </Badge>
          )}
        </Card.Body>

        <Card.Footer px={5} pb={5} pt={0}>
          <Button
            w="full"
            size="sm"
            colorPalette="red"
            variant="ghost"
            onClick={() => removeFromCart(product.id)}
          >
            <FaTrashAlt /> Eliminar
          </Button>
        </Card.Footer>
      </Card.Root>
    );
  }

  // Variante catálogo
  return (
    <Card.Root
      overflow="hidden"
      h="100%"
      transition="transform 0.2s, border-color 0.2s"
      _hover={{ transform: "translateY(-2px)", borderColor: "var(--accent-color) !important" }}
    >
      <Box position="relative">
        <ProductImage product={product} height="200px" />
        {product.category && (
          <Badge position="absolute" top={3} left={3} variant="solid" colorPalette="gray" borderRadius="full" px={2.5}>
            {product.category}
          </Badge>
        )}
      </Box>

      <Card.Body gap={2} p={5}>
        <Card.Title fontSize="md" lineClamp={1}>{product.name}</Card.Title>
        <Card.Description lineClamp={2} color="fg.muted" minH="2.8em">
          {product.description || "Sin descripción"}
        </Card.Description>
        <Flex justify="space-between" align="baseline" mt={2}>
          <Text fontSize="2xl" fontWeight="700" fontFamily="heading">
            {formatUSD(product.amount_usd)}
          </Text>
          <Text fontSize="xs" color={available <= 0 ? "var(--error-color)" : available < 3 ? "orange.fg" : "fg.muted"}>
            {available <= 0 ? "Agotado" : `${available} en stock`}
          </Text>
        </Flex>
      </Card.Body>

      <Card.Footer px={5} pb={5} pt={0}>
        <Button
          w="full"
          onClick={handleAddToCart}
          disabled={available <= 0}
          variant={currentQty > 0 ? "outline" : "solid"}
        >
          <FaCartPlus />
          {currentQty > 0 ? `Añadir otro (${currentQty} en el carrito)` : "Añadir al carrito"}
        </Button>
      </Card.Footer>
    </Card.Root>
  );
};
