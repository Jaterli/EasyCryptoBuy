import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, Heading, Box } from '@chakra-ui/react';
import { DashboardDataType } from '@/shared/types/types';

export function TransactionChart({ data }: { data: DashboardDataType["transaction_trend"] }) {
  
  return (
    <Card.Root p={{ base: 4, md: 6 }} mt={4}>
      <Heading size="md" mb={4}>USD acumulado por día</Heading>            
      
      <Box height="300px">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--separator)" />
            <XAxis dataKey="date" tick={{ fill: "var(--ui-colors-fg-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "var(--ui-colors-fg-muted)", fontSize: 12 }} axisLine={false} tickLine={false} width={56} />
            <Tooltip
              formatter={(value) => [`${value} USD`, 'Monto']}
              contentStyle={{ background: "var(--card-bg-color)", border: "1px solid var(--card-border-color)", borderRadius: 10 }}
            />
            <Line type="monotone" dataKey="amount_usd" stroke="var(--accent-color)" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Card.Root>
  );
}