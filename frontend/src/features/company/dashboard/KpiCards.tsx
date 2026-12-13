import { Card, Flex, Text, SimpleGrid } from '@chakra-ui/react';
import { IconType } from 'react-icons';
import { FaCoins, FaUsers, FaExchangeAlt, FaBoxes } from 'react-icons/fa';

interface KpiProps {
  label: string;
  value: string;
  hint: string;
  icon: IconType;
}

function Kpi({ label, value, hint, icon: IconComp }: KpiProps) {
  return (
    <Card.Root>
      <Card.Body p={5} gap={3}>
        <Flex justify="space-between" align="center">
          <Text fontSize="sm" color="fg.muted" fontWeight="500">{label}</Text>
          <Flex w="36px" h="36px" align="center" justify="center" borderRadius="lg" bg="brand.subtle" color="brand.fg">
            <IconComp aria-hidden="true" />
          </Flex>
        </Flex>
        <Text fontSize={{ base: "2xl", md: "3xl" }} fontWeight="700" fontFamily="heading" lineHeight="1.1">
          {value}
        </Text>
        <Text fontSize="xs" color="fg.muted">{hint}</Text>
      </Card.Body>
    </Card.Root>
  );
}

export function KpiCards({ 
  totalRevenue, 
  activeUsers, 
  totalTransactions,
  inventoryValue 
}: {
  totalRevenue: number;
  activeUsers: number;
  totalTransactions: number;
  inventoryValue: number;
}) {
  return (
    <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
      <Kpi label="Ingresos totales" value={`$${totalRevenue.toLocaleString()}`} hint="USDT" icon={FaCoins} />
      <Kpi label="Usuarios activos" value={activeUsers.toLocaleString()} hint="Últimos 30 días" icon={FaUsers} />
      <Kpi label="Transacciones" value={totalTransactions.toLocaleString()} hint="Total histórico" icon={FaExchangeAlt} />
      <Kpi label="Valor del inventario" value={`$${inventoryValue.toLocaleString()}`} hint="Productos en stock" icon={FaBoxes} />
    </SimpleGrid>
  );
}
