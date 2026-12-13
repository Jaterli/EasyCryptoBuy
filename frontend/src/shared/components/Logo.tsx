import { HStack, Text } from "@chakra-ui/react";

interface LogoProps {
  suffix?: string;
}

/** Marca de EasyCryptoBuy: icono + nombre. */
export function Logo({ suffix }: LogoProps) {
  return (
    <HStack gap={2.5}>
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="8" stroke="var(--accent-color)" strokeWidth="2" />
        <path d="M10 12h12M10 16h8M10 20h12" stroke="var(--accent-color)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <Text as="span" fontFamily="heading" fontWeight="700" fontSize="lg" letterSpacing="-0.01em">
        EasyCryptoBuy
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
