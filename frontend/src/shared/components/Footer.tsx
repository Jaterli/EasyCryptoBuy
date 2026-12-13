import { Box, Flex, Text } from "@chakra-ui/react";
import { PAGE_MAX_W, PAGE_PX } from "@/shared/layout";

export default function Footer() {
  return (
    <Box as="footer" mt="auto" borderTopWidth="1px" borderColor="var(--separator)">
      <Flex
        maxW={PAGE_MAX_W}
        mx="auto"
        px={PAGE_PX}
        py={6}
        gap={2}
        direction={{ base: "column", md: "row" }}
        justify="space-between"
        align="center"
        fontSize="sm"
        color="fg.muted"
      >
        <Text>© {new Date().getFullYear()} EasyCryptoBuy</Text>
        <Text>Pagos en cripto verificados on-chain · Ethereum y Sepolia</Text>
      </Flex>
    </Box>
  );
}
