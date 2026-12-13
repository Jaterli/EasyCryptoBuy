import {
  Box,
  Flex,
  Spacer,
  Button,
  IconButton,
  Drawer,
  CloseButton,
  VStack,
  useBreakpointValue,
  Portal,
  useDisclosure,
  HStack,
  Menu,
  Text,
} from "@chakra-ui/react";
import { useWallet } from "@/features/user/hooks/useWallet";
import { useConnect } from "wagmi";
import { ColorModeButton } from "@/shared/components/ui/color-mode";
import { NavLink } from "react-router-dom";
import { FaShoppingCart, FaPlug, FaPowerOff, FaWallet, FaBars } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import TruncateAddress from "@/shared/components/TruncatedAddress";
import { Logo } from "@/shared/components/Logo";
import { PAGE_MAX_W, PAGE_PX } from "@/shared/layout";

export function Navbar() {
  const { address, isConnected, disconnectWallet } = useWallet();
  const { connectAsync, connectors } = useConnect();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const { open, onOpen, onClose } = useDisclosure();
  const { cart } = useCart();

  const handleConnect = async () => {
    if (connectors.length > 0) {
      try {
        await connectAsync({ connector: connectors[0] });
      } catch (err) {
        console.error("Error al conectar la wallet:", err);
      }
    }
  };

  const NavButton = ({ to, children }: { to: string; children: React.ReactNode }) => (
    <NavLink to={to}>
      {({ isActive }) => (
        <Button
          variant="ghost"
          aria-current={isActive ? "page" : undefined}
          width="full"
          justifyContent="flex-start"
          size="lg"
          onClick={isMobile ? onClose : undefined}
        >
          {children}
        </Button>
      )}
    </NavLink>
  );

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const CartIcon = () => (
    <Box position="relative" display="inline-flex" alignItems="center">
      <FaShoppingCart size={18} />
      {cartCount > 0 && (
        <Box
          as="span"
          position="absolute"
          top="-8px"
          right="-10px"
          minW="18px"
          h="18px"
          px="5px"
          borderRadius="full"
          bg="brand.solid"
          color="brand.contrast"
          fontSize="11px"
          fontWeight="700"
          lineHeight="18px"
          textAlign="center"
        >
          {cartCount}
        </Box>
      )}
    </Box>
  );

  const WalletStatus = () => (
    <Menu.Root>
      <Menu.Trigger asChild>
        <IconButton
          aria-label={isConnected ? "Wallet conectada" : "Conectar wallet"}
          variant="ghost"
          rounded="full"
          size="md"
        >
          {isConnected ? <FaWallet /> : <FaPlug />}
        </IconButton>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content minWidth="200px">
            {isConnected && address && (
              <>
                <Menu.ItemGroup>
                  <Menu.Item value="address" disabled>
                    <VStack align="flex-start" gap={1}>
                      <Text fontSize="xs" opacity={0.7}>Tu dirección:</Text>
                      <TruncateAddress address={address} />
                    </VStack>
                  </Menu.Item>
                </Menu.ItemGroup>
                <Menu.Separator />
                <Menu.Item 
                  value="disconnect"
                  colorPalette="red"
                  onClick={disconnectWallet}
                >
                  <HStack gap={3}>
                    <FaPowerOff />
                    <Text>Desconectar</Text>
                  </HStack>
                </Menu.Item>
              </>
            )}
            {!isConnected && (
              <Menu.Item 
                value="connect"
                colorPalette="green"
                onClick={handleConnect}
              >
                <HStack gap={3}>
                  <FaPlug />
                  <Text>Conectar Wallet</Text>
                </HStack>
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );

  const renderMobileMenu = () => (
    <>
      <WalletStatus />
      <IconButton
        aria-label="Menú principal"
        variant="ghost"
        size="md"
        onClick={onOpen}
      ><FaBars />
      </IconButton>
      
      <Drawer.Root placement="top" open={open} onInteractOutside={onClose}>
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content bg="bg.panel">
              <Drawer.Header fontSize={"lg"}>
                  <Drawer.Title><Logo /></Drawer.Title>
              </Drawer.Header>
              <Drawer.CloseTrigger onClick={onClose} asChild>
                <CloseButton size="sm" />
              </Drawer.CloseTrigger>                      

              <Drawer.Body py={4}>
                <VStack gap={2} align="stretch">

                  {isConnected && address && (
                    <>
                    <HStack gap={2}>
                        <FaWallet />
                        <TruncateAddress address={address} />
                    </HStack>
                    </>
                  )}

                  <NavButton to="/products-catalog">Productos</NavButton>
                  
                  {isConnected && (
                    <>
                      <NavButton to="/purchase-history">Historial de Compras</NavButton>
                      <NavButton to="/profile">Perfil</NavButton>
                    </>
                  )}
                  <NavButton to="/cart-summary">
                    <CartIcon /> <Text as="span" ml={3}>Carrito</Text>
                  </NavButton>

                  <Button
                    width="full"
                    justifyContent="flex-start"
                    colorPalette={isConnected ? "red" : "green"}
                    size="lg"
                    onClick={isConnected ? disconnectWallet : handleConnect}
                  >
                    {isConnected ? <FaPowerOff /> : <FaPlug />}                    
                    {isConnected ? "Desconectar Wallet" : "Conectar Wallet"}
                  </Button>
                  
                  <Flex justify="center" mt={4}>
                    <ColorModeButton size="md" />
                  </Flex>
                </VStack>
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );

  const renderDesktopMenu = () => (
    <HStack gap={1}>
      <NavButton to="/products-catalog">Productos</NavButton>
      {isConnected && (
        <>
          <NavButton to="/purchase-history">Historial</NavButton>
          <NavButton to="/profile">Perfil</NavButton>
        </>
      )}
      <NavLink to="/cart-summary" aria-label={`Carrito (${cartCount} artículos)`}>
        <Flex align="center" justify="center" w="44px" h="44px" borderRadius="md" _hover={{ bg: "var(--button-hover-bg-color)" }}>
          <CartIcon />
        </Flex>
      </NavLink>
      <ColorModeButton size="md" />
      {isConnected ? (
        <WalletStatus />
      ) : (
        <Button ml={2} onClick={handleConnect} colorPalette="brand" borderRadius="lg">
          <FaPlug /> Conectar wallet
        </Button>
      )}
    </HStack>
  );

  return (
    <Box 
      as="nav" 
      py={3}
      position="sticky"
      top={0}
      zIndex="10"
    >
      <Flex align="center" maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX}>
        <NavLink to="/dashboard" aria-label="EasyCryptoBuy, inicio">
          <Logo />
        </NavLink>
        <Spacer />
        {isMobile ? renderMobileMenu() : renderDesktopMenu()}
      </Flex>
    </Box>
  );
}