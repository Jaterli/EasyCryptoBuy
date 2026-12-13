import { authUserAPI } from "@/features/user/services/userApi";
import { toaster } from "@/shared/components/ui/toaster";
import { useSignMessage } from "wagmi";

export type SignatureContext = "login" | "register";

export interface SignedWalletMessage {
  message: string;
  signature: string;
}

const MESSAGE_TEXT: Record<SignatureContext, string> = {
  login: "Estas firmando este mensaje para iniciar sesión de forma segura.",
  register: "Estas firmando este mensaje para registrar tu wallet en EasyCryptoBuy.",
};

export const useWalletAuth = () => {
  const { signMessageAsync } = useSignMessage();

  const generateMessage = (nonce: string, context: SignatureContext) => {
    return JSON.stringify({
      texto: MESSAGE_TEXT[context],
      nonce,
      timestamp: Date.now(),
      context,
      domain: window.location.hostname,
    });
  };

  /** Pide un nonce al backend y lo firma con la wallet para el contexto indicado. */
  const signWalletMessage = async (address: string, context: SignatureContext): Promise<SignedWalletMessage> => {
    const nonceResponse = await authUserAPI.getNonce(address);
    const message = generateMessage(nonceResponse.data.nonce, context);
    const signature = await signMessageAsync({ message });
    return { message, signature };
  };

  const authenticateWallet = async (address: string) => {
    try {
      const { message, signature } = await signWalletMessage(address, "login");

      const authResponse = await authUserAPI.authenticate({
        wallet_address: address,
        signature,
        message, // Enviamos el mensaje completo
      });

      const { data } = authResponse;

      if (data.success) {
        localStorage.setItem('userToken', data.access_token);
        localStorage.setItem('userRefreshToken', data.refresh_token);
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }

    } catch (error) {
      console.error("Authentication error:", error);
      toaster.create({
        title: "Error en la autenticación",
        description: "No se pudo completar la autenticación con la wallet",
        type: "error",
        duration: 4000
      });
      return { success: false, error };
    }
  };

  return { authenticateWallet, signWalletMessage };
};
