import { HStack, Text } from "@chakra-ui/react";

interface LogoProps {
  suffix?: string;
}

/** Marca de EasyCryptoBuy: icono + nombre. */
export function Logo({ suffix }: LogoProps) {
  return (
    <HStack gap={2.5}>
      <img src="/logo-icon.png" width={30} height={30} alt="" style={{ display: "block" }} />
      <Text as="span" fontFamily="heading" fontWeight="700" fontSize="lg" letterSpacing="-0.01em">
        {/* Como en el logo: "Easy" en azul */}
        <Text as="span" color={{ base: "#1D4ED8", _dark: "#60A5FA" }}>Easy</Text>CryptoBuy
      </Text>
      {suffix && (
        <Text
          as="span"
          fontSize="xs"
          fontWeight="600"
          px={2}
          py={0.5}
          borderRadius="full"
          bg="brand.subtle"
          color="brand.fg"
        >
          {suffix}
        </Text>
      )}
    </HStack>
  );
}
