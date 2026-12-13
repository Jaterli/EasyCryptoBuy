import { Box, Flex, HStack, Link, Text } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { PAGE_MAX_W, PAGE_PX } from "@/shared/layout";
import { LEGAL, LEGAL_ROUTES } from "@/features/legal/legalInfo";

const LEGAL_LINKS = [
  { to: LEGAL_ROUTES.notice, label: "Aviso Legal" },
  { to: LEGAL_ROUTES.privacy, label: "Privacidad" },
  { to: LEGAL_ROUTES.cookies, label: "Cookies" },
];

export default function Footer() {
  return (
    <Box as="footer" mt="auto" borderTopWidth="1px" borderColor="var(--separator)">
      <Flex
        maxW={PAGE_MAX_W}
        mx="auto"
        px={PAGE_PX}
        py={6}
        gap={{ base: 3, md: 6 }}
        direction={{ base: "column", md: "row" }}
        justify="space-between"
        align={{ base: "center", md: "center" }}
        textAlign={{ base: "center", md: "left" }}
        fontSize="sm"
        color="fg.muted"
      >
        <Text>
          © {new Date().getFullYear()} EasyCryptoBuy · Desarrollado por{" "}
          <Link href={LEGAL.website} target="_blank" rel="noopener noreferrer" color="fg" fontWeight="500">
            {LEGAL.brand}
          </Link>{" "}
        </Text>
        <HStack as="nav" aria-label="Información legal" gap={5} wrap="wrap" justify="center" bg="transparent" borderBottom="none" backdropFilter="none">
          {LEGAL_LINKS.map((item) => (
            <Link key={item.to} asChild color="fg.muted" _hover={{ color: "fg" }}>
              <RouterLink to={item.to}>{item.label}</RouterLink>
            </Link>
          ))}
        </HStack>
      </Flex>
    </Box>
  );
}
