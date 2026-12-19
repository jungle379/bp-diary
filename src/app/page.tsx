"use client";

import {
  Alert,
  AppShell,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Divider,
  Group,
  NumberInput,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import {
  SignInButton,
  SignUpButton,
  UserButton,
  useAuth,
} from "@clerk/nextjs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "@mantine/form";
import { useState } from "react";

type BloodPressureRecord = {
  id: string;
  recordDate: string;
  systolic: number;
  diastolic: number;
  meals: string;
  notes: string;
};

type RecordFormValues = {
  recordDate: string;
  systolic: string | number;
  diastolic: string | number;
  meals: string;
  notes: string;
};

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function getRecords(): Promise<BloodPressureRecord[]> {
  const response = await fetch("/api/records");
  if (!response.ok) {
    throw new Error("記録を読み込めませんでした。時間をおいて再度お試しください。");
  }
  return response.json();
}

async function saveRecord(values: RecordFormValues) {
  const response = await fetch("/api/records", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...values,
      systolic: Number(values.systolic),
      diastolic: Number(values.diastolic),
    }),
  });
  if (!response.ok) {
    const body = (await response.json()) as { error?: string };
    throw new Error(body.error ?? "記録を保存できませんでした。");
  }
  return (await response.json()) as BloodPressureRecord;
}

async function deleteRecord(id: string) {
  const response = await fetch(`/api/records/${id}`, { method: "DELETE" });
  if (!response.ok) {
    throw new Error("記録を削除できませんでした。時間をおいて再度お試しください。");
  }
}

function SignedOutPanel() {
  return (
    <Card className="auth-card" padding="xl" radius="lg" withBorder>
      <Stack align="center" gap="md">
        <Text size="3rem" aria-hidden="true">
          ♡
        </Text>
        <Title order={2} ta="center">
          あなたの毎日を、やさしく記録
        </Title>
        <Text c="dimmed" ta="center" maw={420}>
          血圧・食事・メモを日ごとに記録できます。記録はアカウントごとに管理されます。
        </Text>
        <Group mt="sm">
          <SignInButton>
            <Button variant="default" size="md">
              ログイン
            </Button>
          </SignInButton>
          <SignUpButton>
            <Button size="md">アカウントを作成</Button>
          </SignUpButton>
        </Group>
      </Stack>
    </Card>
  );
}

function RecordForm({
  onSaved,
}: {
  onSaved: (record: BloodPressureRecord) => void;
}) {
  const [saveError, setSaveError] = useState("");
  const queryClient = useQueryClient();
  const form = useForm<RecordFormValues>({
    mode: "controlled",
    initialValues: {
      recordDate: localDateString(),
      systolic: "",
      diastolic: "",
      meals: "",
      notes: "",
    },
    validate: {
      recordDate: (value) =>
        /^\d{4}-\d{2}-\d{2}$/.test(value) ? null : "日付を入力してください",
      systolic: (value) =>
        Number.isInteger(Number(value)) && Number(value) >= 50 && Number(value) <= 300
          ? null
          : "50〜300の整数を入力してください",
      diastolic: (value) =>
        Number.isInteger(Number(value)) && Number(value) >= 30 && Number(value) <= 200
          ? null
          : "30〜200の整数を入力してください",
    },
  });

  const mutation = useMutation({
    mutationFn: saveRecord,
    onSuccess: async (record) => {
      await queryClient.invalidateQueries({ queryKey: ["records"] });
      form.reset();
      form.setFieldValue("recordDate", localDateString());
      setSaveError("");
      onSaved(record);
    },
    onError: (error) => setSaveError(error.message),
  });

  const handleSubmit = form.onSubmit((values) => {
    if (Number(values.systolic) <= Number(values.diastolic)) {
      form.setFieldError("diastolic", "下の血圧は上の血圧より低い値を入力してください");
      return;
    }
    setSaveError("");
    mutation.mutate(values);
  });

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="md">
        <TextInput
          label="記録日"
          type="date"
          max={localDateString()}
          {...form.getInputProps("recordDate")}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <NumberInput
            label="上の血圧"
            description="収縮期血圧"
            suffix=" mmHg"
            min={50}
            max={300}
            allowDecimal={false}
            allowNegative={false}
            {...form.getInputProps("systolic")}
          />
          <NumberInput
            label="下の血圧"
            description="拡張期血圧"
            suffix=" mmHg"
            min={30}
            max={200}
            allowDecimal={false}
            allowNegative={false}
            {...form.getInputProps("diastolic")}
          />
        </SimpleGrid>
        <Textarea
          label="食事"
          placeholder="例：朝食、昼食、夕食など"
          minRows={2}
          maxLength={1000}
          {...form.getInputProps("meals")}
        />
        <Textarea
          label="備考"
          placeholder="体調や気づいたことなど"
          minRows={2}
          maxLength={2000}
          {...form.getInputProps("notes")}
        />
        {saveError && (
          <Alert color="red" title="保存できませんでした">
            {saveError}
          </Alert>
        )}
        <Button type="submit" loading={mutation.isPending} fullWidth>
          記録を保存
        </Button>
      </Stack>
    </form>
  );
}

function RecordHistory() {
  const [deleteError, setDeleteError] = useState("");
  const [today] = useState(localDateString);
  const query = useQuery({
    queryKey: ["records"],
    queryFn: getRecords,
  });
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: deleteRecord,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["records"] });
      setDeleteError("");
    },
    onError: (error) => setDeleteError(error.message),
  });

  const records = query.data ?? [];
  const recentCount = records.filter((record) => {
    const age = Date.parse(today) - Date.parse(record.recordDate);
    return age >= 0 && age < 7 * 24 * 60 * 60 * 1000;
  }).length;

  return (
    <Stack gap="lg">
      {deleteError && (
        <Alert color="red" title="削除できませんでした">
          {deleteError}
        </Alert>
      )}
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <Card className="stat-card" padding="lg" radius="lg" withBorder>
          <Text c="dimmed" size="sm">
            記録した日数（直近7日）
          </Text>
          <Group align="baseline" gap={6} mt={6}>
            <Text size="2rem" fw={700}>
              {query.isLoading ? "—" : recentCount}
            </Text>
            <Text c="dimmed">日</Text>
          </Group>
        </Card>
        <Card className="stat-card" padding="lg" radius="lg" withBorder>
          <Text c="dimmed" size="sm">
            最近の記録
          </Text>
          {query.isLoading ? (
            <Skeleton h={36} w={170} mt={6} />
          ) : records[0] ? (
            <Text size="lg" fw={700} mt={6}>
              {records[0].systolic} / {records[0].diastolic}{" "}
              <Text component="span" size="sm" fw={400} c="dimmed">
                mmHg
              </Text>
            </Text>
          ) : (
            <Text c="dimmed" mt={6}>
              まだ記録がありません
            </Text>
          )}
        </Card>
      </SimpleGrid>
      <Card className="history-card" padding="xl" radius="lg" withBorder>
        <Group justify="space-between" mb="md">
          <div>
            <Title order={2}>記録の履歴</Title>
            <Text c="dimmed" size="sm" mt={4}>
              新しい順に最大90日分を表示します
            </Text>
          </div>
          <Badge variant="light" color="teal">
            {records.length} 件
          </Badge>
        </Group>
        <Divider mb="md" />
        {query.isLoading ? (
          <Stack>
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} h={78} />
            ))}
          </Stack>
        ) : query.isError ? (
          <Alert color="red" title="履歴を表示できません">
            {query.error.message}
          </Alert>
        ) : records.length === 0 ? (
          <Text c="dimmed" ta="center" py="xl">
            最初の記録を追加すると、ここに表示されます。
          </Text>
        ) : (
          <Table.ScrollContainer minWidth={620}>
            <Table verticalSpacing="md">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>日付</Table.Th>
                  <Table.Th>血圧</Table.Th>
                  <Table.Th>食事・備考</Table.Th>
                  <Table.Th aria-label="操作" />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {records.map((record) => (
                  <Table.Tr key={record.id}>
                    <Table.Td>{record.recordDate}</Table.Td>
                    <Table.Td fw={600} className="reading-cell">
                      {record.systolic} / {record.diastolic}{" "}
                      <Text component="span" size="xs" c="dimmed">
                        mmHg
                      </Text>
                    </Table.Td>
                    <Table.Td maw={280}>
                      {record.meals && (
                        <Text size="sm" lineClamp={2}>
                          食事：{record.meals}
                        </Text>
                      )}
                      {record.notes && (
                        <Text size="sm" c="dimmed" lineClamp={2}>
                          備考：{record.notes}
                        </Text>
                      )}
                      {!record.meals && !record.notes && (
                        <Text size="sm" c="dimmed">
                          —
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Button
                        variant="subtle"
                        color="red"
                        size="xs"
                        loading={deleteMutation.isPending && deleteMutation.variables === record.id}
                        onClick={() => {
                          if (window.confirm(`${record.recordDate}の記録を削除しますか？`)) {
                            deleteMutation.mutate(record.id);
                          }
                        }}
                      >
                        削除
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Card>
      <Text size="xs" c="dimmed" ta="center">
        このアプリは記録を補助するもので、医療上の判断や診断を行うものではありません。
      </Text>
    </Stack>
  );
}

function Dashboard() {
  const [savedMessage, setSavedMessage] = useState("");

  return (
    <AppShell header={{ height: 72 }} padding={0}>
      <AppShell.Header className="app-header">
        <Container size="lg" h="100%">
          <Group justify="space-between" h="100%">
            <Group gap="sm">
              <Box className="brand-mark" aria-hidden="true">
                ♥
              </Box>
              <div>
                <Text fw={700} size="lg" lh={1.2}>
                  からだ日記
                </Text>
                <Text size="xs" c="dimmed">
                  血圧と食事を、毎日の習慣に
                </Text>
              </div>
            </Group>
            <UserButton />
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Main className="app-main">
        <Container size="lg" py={{ base: 28, sm: 44 }}>
          <Stack gap="xl">
            <Box>
              <Badge color="teal" variant="light" mb="sm">
                DAILY HEALTH LOG
              </Badge>
              <Title className="page-title" order={1}>
                今日の記録
              </Title>
              <Text c="dimmed" mt="xs">
                からだの変化を、無理なく書き留めましょう。
              </Text>
            </Box>
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
              <Card className="entry-card" padding="xl" radius="lg" withBorder>
                <Title order={2} mb="lg">
                  血圧・食事を入力
                </Title>
                <RecordForm onSaved={(record) => setSavedMessage(`${record.recordDate}の記録を保存しました。`)} />
              </Card>
              <RecordHistory />
            </SimpleGrid>
            {savedMessage && (
              <Alert
                color="teal"
                title="記録しました"
                withCloseButton
                onClose={() => setSavedMessage("")}
              >
                {savedMessage}
              </Alert>
            )}
          </Stack>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}

export default function Home() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return (
      <main className="auth-page">
        <Skeleton h={320} w="min(100%, 560px)" />
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="auth-page">
        <SignedOutPanel />
      </main>
    );
  }

  return <Dashboard />;
}
