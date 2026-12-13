import { useCallback } from "react";
import { toaster } from "@/shared/components/ui/toaster";
import { useWallet } from "@/features/user/hooks/useWallet";
import { axiosUserAPI } from "@/features/user/services/userApi";
import { useWalletAuth } from "@/features/user/auth/WalletAuthService";

interface FormData {
  name: string;
  email: string;
}

export function useRegisterWallet() {
  const { address, authenticate, startSession } = useWallet();
  const { signWalletMessage } = useWalletAuth();

  const registerWallet = useCallback(async (formData: FormData) => {
    if (!address) {
      toaster.create({
        title: "Error",
        description: "No hay wallet conectada",
        type: "error",
        duration: 3000,
      });
      return { success: false };
    }

    try {
      // La firma demuestra que quien registra controla la wallet
      const { message, signature } = await signWalletMessage(address, "register");

      const response = await axiosUserAPI.registerWallet({
        wallet_address: address,
        name: formData.name,
        email: formData.email,
        signature,
        message,
      });

      if (response.success) {
        // El backend devuelve ya la sesión: no hace falta una segunda firma
        let authResult = false;
        if (response.access_token && response.refresh_token) {
          startSession(response.access_token, response.refresh_token);
          authResult = true;
        } else {
          authResult = await authenticate();
        }
        
        toaster.create({
          title: "Registro exitoso",
          description: "Tu wallet ha sido registrada correctamente",
          type: "success",
          duration: 3000,
        });
        
        return { 
          success: true,
          authenticated: authResult 
        };
      } else {
        toaster.create({
          title: "Registro fallido",
          description: response.error || "Error desconocido",
          type: "error",
          duration: 4000,
        });
        return { success: false };
      }
    } catch (err) {    
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      toaster.create({
        title: "Error en registro",
        description: errorMessage,
        type: "error",
        duration: 4000,
      });
      return { success: false };
    }
  }, [address, authenticate, startSession, signWalletMessage]);

  return { registerWallet };
}