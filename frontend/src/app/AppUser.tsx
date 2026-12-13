import { Outlet, Route, Routes } from "react-router-dom";
import { Box, Flex } from "@chakra-ui/react";
import { Toaster } from "@/shared/components/ui/toaster";
import { Navbar } from "@/features/user/components/NavbarUser";
import { WalletProvider } from "@/features/user/context/WalletProvider";
import RegisterWalletPage from "@/features/user/pages/RegisterWalletPage";
import Footer from "@/shared/components/Footer";
import { Payment } from "@/features/user/Payment/Payment";
import { PurchaseHistory } from "@/features/user/components/PurchaseHistory";
import Home from "@/features/user/pages/UserDashboard";
import RequireWallet from "@/features/user/guards/RequireWallet";
import RequireRegistration from "@/features/user/guards/RequireRegistration";
import NotFoundPage from "@/features/user/pages/NotFoundPage";
import { ProductCatalogPage } from "@/features/user/pages/ProductCatalogPage";
import { CartProvider } from "@/features/user/context/CartContext";
import { CartSummaryPage } from "@/features/user/pages/CartSummaryPage";
import ProfilePage from "@/features/user/pages/ProfilePage";
import { AuthDialogProvider } from "@/features/user/context/AuthDialogContext";
import { RequireAuthentication } from "@/features/user/guards/RequireAuthentication";
import LandingPage from "@/features/landing/LandingPage";
import { LegalNoticePage, PrivacyPolicyPage, CookiesPolicyPage } from "@/features/legal/LegalPages";
import { LEGAL_ROUTES } from "@/features/legal/legalInfo";
import { PAGE_MAX_W, PAGE_PX } from "@/shared/layout";

// Layout de la tienda: barra de navegación, contenido y pie
const StoreLayout = () => (
  <Flex direction="column" minH="100vh">
    <Navbar />
    <Box as="main" flex="1" pt={{ base: 4, md: 8 }} pb={{ base: 10, md: 16 }}>
      <Box maxW={PAGE_MAX_W} mx="auto" px={PAGE_PX}>
        <Outlet />
      </Box>
    </Box>
    <Footer />
  </Flex>
);

export const AppUser = () => {
  return (
    <WalletProvider>
      <CartProvider>
        <AuthDialogProvider> 
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route element={<StoreLayout />}>
              <Route path="/dashboard" element={<Home />} />
              <Route path="/products-catalog" element={<ProductCatalogPage />} />
              <Route path="/cart-summary" element={<CartSummaryPage />} />
              <Route path="/purchase-history" element={<RequireWallet><RequireRegistration><RequireAuthentication><PurchaseHistory /></RequireAuthentication></RequireRegistration></RequireWallet>} />
              <Route path="/payment" element={<RequireWallet><RequireRegistration><Payment /></RequireRegistration></RequireWallet>} />
              <Route path="/register-wallet" element={<RequireWallet><RegisterWalletPage /></RequireWallet>} />
              <Route path="/profile" element={<RequireWallet><RequireRegistration><RequireAuthentication><ProfilePage /></RequireAuthentication></RequireRegistration></RequireWallet>} />
              <Route path={LEGAL_ROUTES.notice} element={<LegalNoticePage />} />
              <Route path={LEGAL_ROUTES.privacy} element={<PrivacyPolicyPage />} />
              <Route path={LEGAL_ROUTES.cookies} element={<CookiesPolicyPage />} />
              <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
        <Toaster />
        </AuthDialogProvider>
        </CartProvider> 
    </WalletProvider>
  );
};

export default AppUser;