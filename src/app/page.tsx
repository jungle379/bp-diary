"use client";

import {
  Alert,
  ActionIcon,
  AppShell,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Divider,
  Group,
  NumberInput,
  Modal,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "@mantine/form";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { BloodPressureRecord } from "@/lib/record-types";

// レコードフォームの入力値の型定義
type RecordFormValues = {
  recordDate: string;
  systolic: string | number;
  diastolic: string | number;
  breakfast: string;
  lunch: string;
  dinner: string;
  notes: string;
};

// 現在の日付を "YYYY-MM-DD" 形式の文字列で取得する関数
function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function useLocalDate() {
  return useSyncExternalStore(
    () => () => {},
    localDateString,
    () => ""
  );
}

// レコードを取得する関数
async function getRecords(month?: string): Promise<BloodPressureRecord[]> {
  const url = month ? `/api/records?month=${encodeURIComponent(month)}` : "/api/records";
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("記録を読み込めませんでした。時間をおいて再度お試しください。");
  }
  return response.json();
}

// レコードを保存する関数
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

// レコードを更新する関数
async function updateRecord(id: string, values: RecordFormValues) {
  const response = await fetch(`/api/records/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...values,
      systolic: Number(values.systolic),
      diastolic: Number(values.diastolic),
    }),
  });
  if (!response.ok) {
    const body = (await response.json()) as { error?: string };
    throw new Error(body.error ?? "記録を更新できませんでした。");
  }
  return (await response.json()) as BloodPressureRecord;
}

// レコードを削除する関数
async function deleteRecord(id: string) {
  const response = await fetch(`/api/records/${id}`, { method: "DELETE" });
  if (!response.ok) {
    throw new Error("記録を削除できませんでした。時間をおいて再度お試しください。");
  }
}

// レコードフォームコンポーネント
function RecordForm({
  onSaved,
  record,
}: {
  onSaved: (record: BloodPressureRecord) => void;
  record?: BloodPressureRecord;
}) {
  const [saveError, setSaveError] = useState("");
  const today = useLocalDate();
  const queryClient = useQueryClient();
  const form = useForm<RecordFormValues>({
    mode: "controlled",
    initialValues: {
      recordDate: record?.recordDate ?? today,
      systolic: record?.systolic ?? "",
      diastolic: record?.diastolic ?? "",
      breakfast: record?.breakfast ?? "",
      lunch: record?.lunch ?? "",
      dinner: record?.dinner ?? "",
      notes: record?.notes ?? "",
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

  useEffect(() => {
    if (today && !record) {
      form.setFieldValue("recordDate", today);
    }
  }, [form, record, today]);

  const mutation = useMutation({
    mutationFn: (values: RecordFormValues) =>
      record ? updateRecord(record.id, values) : saveRecord(values),
    onSuccess: async (savedRecord) => {
      await queryClient.invalidateQueries({ queryKey: ["records"] });
      if (!record) {
        form.reset();
        form.setFieldValue("recordDate", localDateString());
      }
      setSaveError("");
      onSaved(savedRecord);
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
          max={today || undefined}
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
          label="朝食"
          placeholder="朝食の内容"
          minRows={2}
          maxLength={1000}
          {...form.getInputProps("breakfast")}
        />
        <Textarea
          label="昼食"
          placeholder="昼食の内容"
          minRows={2}
          maxLength={1000}
          {...form.getInputProps("lunch")}
        />
        <Textarea
          label="夕食"
          placeholder="夕食の内容"
          minRows={2}
          maxLength={1000}
          {...form.getInputProps("dinner")}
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
          {record ? "変更を保存" : "記録を保存"}
        </Button>
      </Stack>
    </form>
  );
}

// 月を変更する関数
function changeMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

// 血圧グラフコンポーネント
function BloodPressureChart() {
  const today = useLocalDate();
  const currentMonth = today.slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState("");
  const month = selectedMonth || currentMonth;
  const query = useQuery({
    queryKey: ["records", "month", month],
    queryFn: () => getRecords(month),
    enabled: Boolean(month),
  });
  if (!month) {
    return (
      <Card className="chart-card" padding="xl" radius="lg" withBorder>
        <Skeleton h={300} />
      </Card>
    );
  }
  const records = query.data ?? [];
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const width = 760;
  const height = 300;
  const left = 52;
  const right = 18;
  const top = 20;
  const bottom = 42;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const values = records.flatMap((record) => [record.systolic, record.diastolic]);
  const minValue = values.length
    ? Math.floor((Math.min(...values) - 10) / 10) * 10
    : 40;
  const maxValue = values.length
    ? Math.ceil((Math.max(...values) + 10) / 10) * 10
    : 200;
  const valueRange = Math.max(maxValue - minValue, 10);
  const xForDay = (day: number) => left + ((day - 1) / Math.max(daysInMonth - 1, 1)) * plotWidth;
  const yForValue = (value: number) =>
    top + ((maxValue - value) / valueRange) * plotHeight;
  const pathFor = (key: "systolic" | "diastolic") =>
    records
      .map((record, index) => {
        const x = xForDay(Number(record.recordDate.slice(-2)));
        const y = yForValue(record[key]);
        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  const tickDays = [...new Set([1, 5, 10, 15, 20, 25, daysInMonth])];
  const tickValues = Array.from({ length: 5 }, (_, index) =>
    Math.round(maxValue - (valueRange * index) / 4)
  );
  const monthLabel = new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));

  return (
    <Card className="chart-card" padding="xl" radius="lg" withBorder>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2}>月ごとの血圧</Title>
          <Text c="dimmed" size="sm" mt={4}>
            1か月分の上・下の血圧（mmHg）
          </Text>
        </div>
        <Group gap="xs">
          <Button
            variant="default"
            size="xs"
            aria-label="前の月"
            onClick={() => setSelectedMonth((value) => changeMonth(value || month, -1))}
          >
            ‹
          </Button>
          <Text fw={600} aria-live="polite">
            {monthLabel}
          </Text>
          <Button
            variant="default"
            size="xs"
            aria-label="次の月"
            disabled={month >= currentMonth}
            onClick={() => setSelectedMonth((value) => changeMonth(value || month, 1))}
          >
            ›
          </Button>
        </Group>
      </Group>
      <Group gap="lg" mb="sm" role="list" aria-label="グラフの凡例">
        <Group gap="xs" role="listitem">
          <span className="chart-legend-dot chart-legend-systolic" aria-hidden="true" />
          <Text size="sm">上の血圧</Text>
        </Group>
        <Group gap="xs" role="listitem">
          <span className="chart-legend-dot chart-legend-diastolic" aria-hidden="true" />
          <Text size="sm">下の血圧</Text>
        </Group>
      </Group>
      {query.isLoading ? (
        <Skeleton h={300} />
      ) : query.isError ? (
        <Alert color="red" title="グラフを表示できません">
          {query.error.message}
        </Alert>
      ) : records.length === 0 ? (
        <Text c="dimmed" ta="center" py="xl">
          この月の記録はありません。
        </Text>
      ) : (
        <div className="chart-scroll">
          <svg
            className="blood-pressure-chart"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${monthLabel}の血圧記録。上の血圧と下の血圧を日ごとに表示しています。`}
          >
            {tickValues.map((value) => {
              const y = yForValue(value);
              return (
                <g key={value}>
                  <line
                    x1={left}
                    y1={y}
                    x2={width - right}
                    y2={y}
                    className="chart-grid-line"
                  />
                  <text x={left - 10} y={y + 4} textAnchor="end" className="chart-axis-label">
                    {value}
                  </text>
                </g>
              );
            })}
            {tickDays.map((day) => {
              const x = xForDay(day);
              return (
                <g key={day}>
                  <line
                    x1={x}
                    y1={top}
                    x2={x}
                    y2={height - bottom}
                    className="chart-grid-line chart-grid-vertical"
                  />
                  <text
                    x={x}
                    y={height - 12}
                    textAnchor="middle"
                    className="chart-axis-label"
                  >
                    {day}
                  </text>
                </g>
              );
            })}
            <path d={pathFor("systolic")} className="chart-line chart-line-systolic" />
            <path d={pathFor("diastolic")} className="chart-line chart-line-diastolic" />
            {records.map((record) => {
              const day = Number(record.recordDate.slice(-2));
              return (
                <g key={record.id}>
                  <circle
                    cx={xForDay(day)}
                    cy={yForValue(record.systolic)}
                    r={4}
                    className="chart-point chart-point-systolic"
                  >
                    <title>
                      {day}日 上の血圧 {record.systolic} mmHg
                    </title>
                  </circle>
                  <circle
                    cx={xForDay(day)}
                    cy={yForValue(record.diastolic)}
                    r={4}
                    className="chart-point chart-point-diastolic"
                  >
                    <title>
                      {day}日 下の血圧 {record.diastolic} mmHg
                    </title>
                  </circle>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </Card>
  );
}

// 記録履歴コンポーネント
function RecordHistory() {
  const [deleteError, setDeleteError] = useState("");
  const [editingRecord, setEditingRecord] = useState<BloodPressureRecord | null>(null);
  const [missedDatesOpened, setMissedDatesOpened] = useState(false);
  const today = useLocalDate();
  const query = useQuery({
    queryKey: ["records"],
    queryFn: () => getRecords(),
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
  const month = today.slice(0, 7);
  const recordedDates = new Set(records.map((record) => record.recordDate));
  const missedDates = today
    ? Array.from({ length: Number(today.slice(-2)) }, (_, index) => {
        return `${month}-${String(index + 1).padStart(2, "0")}`;
      }).filter((date) => !recordedDates.has(date))
    : [];
  const monthLabel = month
    ? new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "long",
        timeZone: "UTC",
      }).format(new Date(`${month}-01T00:00:00Z`))
    : "";

  return (
    <Stack gap="lg">
      {deleteError && (
        <Alert color="red" title="削除できませんでした">
          {deleteError}
        </Alert>
      )}
      <Modal
        opened={editingRecord !== null}
        onClose={() => setEditingRecord(null)}
        title="記録を編集"
        centered
      >
        {editingRecord && (
          <RecordForm
            key={editingRecord.id}
            record={editingRecord}
            onSaved={() => setEditingRecord(null)}
          />
        )}
      </Modal>
      <Modal
        opened={missedDatesOpened}
        onClose={() => setMissedDatesOpened(false)}
        title={`${monthLabel}の未計測日`}
        centered
      >
        {query.isError ? (
          <Alert color="red" title="記録を読み込めませんでした">
            {query.error.message}
          </Alert>
        ) : missedDates.length === 0 ? (
          <Text c="dimmed">未計測日はありません。</Text>
        ) : (
          <Stack gap="xs">
            {missedDates.map((date) => (
              <Text key={date}>{date}</Text>
            ))}
          </Stack>
        )}
      </Modal>
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <Card className="stat-card" padding="lg" radius="lg" withBorder>
          <Group justify="space-between" align="center">
            <div>
              <Text c="dimmed" size="sm">
                当月のはかり忘れ
              </Text>
              <Group align="baseline" gap={6} mt={6}>
                <Text size="2rem" fw={700}>
                  {query.isLoading || query.isError || !today ? "—" : missedDates.length}
                </Text>
                <Text c="dimmed">日</Text>
              </Group>
            </div>
            <Button
              variant="subtle"
              size="xs"
              disabled={query.isLoading || query.isError || !today}
              onClick={() => setMissedDatesOpened(true)}
            >
              日付を見る
            </Button>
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
                      {[
                        ["朝食", record.breakfast],
                        ["昼食", record.lunch],
                        ["夕食", record.dinner],
                        ["食事（旧記録）", record.legacyMeals],
                      ]
                        .filter(([, value]) => value)
                        .map(([label, value]) => (
                          <Text key={label} size="sm" lineClamp={2}>
                            {label}：{value}
                          </Text>
                        ))}
                      {record.notes && (
                        <Text size="sm" c="dimmed" lineClamp={2}>
                          備考：{record.notes}
                        </Text>
                      )}
                      {!record.breakfast &&
                        !record.lunch &&
                        !record.dinner &&
                        !record.legacyMeals &&
                        !record.notes && (
                          <Text size="sm" c="dimmed">
                            —
                          </Text>
                        )}
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <ActionIcon
                          variant="light"
                          color="teal"
                          aria-label={`${record.recordDate}の記録を編集`}
                          title="編集"
                          onClick={() => setEditingRecord(record)}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          </svg>
                        </ActionIcon>
                        <ActionIcon
                          variant="light"
                          color="red"
                          aria-label={`${record.recordDate}の記録を削除`}
                          title="削除"
                          loading={deleteMutation.isPending && deleteMutation.variables === record.id}
                          onClick={() => {
                            if (window.confirm(`${record.recordDate}の記録を削除しますか？`)) {
                              deleteMutation.mutate(record.id);
                            }
                          }}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="m19 6-1 14H6L5 6" />
                            <path d="M10 11v5M14 11v5" />
                          </svg>
                        </ActionIcon>
                      </Group>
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

// ダッシュボードコンポーネント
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
            <BloodPressureChart />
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

// ホームページコンポーネント
export default function Home() {
  return <Dashboard />;
}
