import { Jua_400Regular } from '@expo-google-fonts/jua/400Regular';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  AppState,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, type EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatBirthInput, getAges, validateBirth } from './age';

type Person = { id: string; name: string; birth: string };
type Draft = { id: string | null; name: string; birth: string };

const STORAGE_KEY = 'people';

const INK = '#2B1B3D';
/** 목록 순서대로 돌아가며 쓰는 카드 색 */
const CARD_COLORS = ['#FFC93C', '#FF9B8A', '#8FDCCB', '#9CC9FF', '#D3B5FF'];

export default function App() {
  const [fontLoaded, fontError] = useFonts({ Jua: Jua_400Regular });
  if (!fontLoaded && !fontError) return <View style={styles.screen} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Home />
    </SafeAreaProvider>
  );
}

/** 앱을 켜 둔 채 날짜가 바뀌어도 나이가 갱신되도록 현재 날짜를 따라간다. */
function useToday() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const refresh = () =>
      setToday((prev) => {
        const now = new Date();
        return now.toDateString() === prev.toDateString() ? prev : now;
      });
    const timer = setInterval(refresh, 30_000);
    const sub = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return today;
}

function Home() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => setPeople(json ? JSON.parse(json) : []))
      .catch(() => setLoadFailed(true));
  }, []);

  const save = async (next: Person[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setPeople(next);
    setDraft(null);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <FlatList
        data={people ?? []}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          const ages = getAges(item.birth, today);
          return (
            <Pressable
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: CARD_COLORS[index % CARD_COLORS.length] },
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityHint="눌러서 수정하거나 삭제"
              onPress={() => setDraft(item)}
            >
              <Text style={styles.name}>{item.name}</Text>
              <View style={styles.ages}>
                <Text style={styles.korean}>
                  {ages.korean}
                  <Text style={styles.unit}>살</Text>
                </Text>
                <View style={styles.pill}>
                  <Text style={styles.international}>만 {ages.international}세</Text>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          loadFailed || people ? (
            <View style={styles.empty}>
              <Image source={require('./assets/cake.png')} style={styles.cake} />
              <Text style={styles.emptyText}>
                {loadFailed
                  ? '저장된 목록을 불러오지 못했어요.\n앱을 다시 실행해 주세요.'
                  : '아직 아무도 없어요.\n첫 번째 사람을 추가해 보세요.'}
              </Text>
            </View>
          ) : undefined
        }
      />
      {people && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Pressable
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={() => setDraft({ id: null, name: '', birth: '' })}
          >
            <Text style={styles.primaryText}>추가</Text>
          </Pressable>
        </View>
      )}
      {people && draft && (
        <PersonForm
          initial={draft}
          insets={insets}
          onClose={() => setDraft(null)}
          onSave={(name, birth) =>
            save(
              draft.id
                ? people.map((p) => (p.id === draft.id ? { ...p, name, birth } : p))
                : [...people, { id: `${Date.now()}`, name, birth }],
            )
          }
          onDelete={() => save(people.filter((p) => p.id !== draft.id))}
        />
      )}
    </View>
  );
}

type FormProps = {
  initial: Draft;
  insets: EdgeInsets;
  onClose: () => void;
  onSave: (name: string, birth: string) => Promise<void>;
  onDelete: () => Promise<void>;
};

function PersonForm({ initial, insets, onClose, onSave, onDelete }: FormProps) {
  const [name, setName] = useState(initial.name);
  const [birth, setBirth] = useState(initial.birth);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch {
      setError('저장하지 못했어요. 다시 시도해 주세요.');
      setBusy(false);
    }
  };

  const submit = () => {
    const problem = name.trim() ? validateBirth(birth, new Date()) : '이름을 입력해 주세요.';
    setError(problem);
    if (!problem) run(() => onSave(name.trim(), birth));
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.overlay, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
      >
        <Pressable style={styles.backdrop} accessibilityLabel="닫기" onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>{initial.id ? '정보 수정' : '누구의 나이인가요?'}</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="이름"
            placeholderTextColor="#75697F"
            accessibilityLabel="이름"
            maxLength={20}
            autoFocus={!initial.id}
          />
          <TextInput
            style={styles.input}
            value={birth}
            onChangeText={(t) => setBirth(formatBirthInput(t))}
            placeholder="생년월일 8자리"
            placeholderTextColor="#75697F"
            accessibilityLabel="생년월일"
            keyboardType="number-pad"
            maxLength={10}
          />
          {error && <Text style={styles.error}>{error}</Text>}
          <Pressable
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            accessibilityRole="button"
            disabled={busy}
            onPress={submit}
          >
            <Text style={styles.primaryText}>저장</Text>
          </Pressable>
          {initial.id && (
            <Pressable
              style={styles.delete}
              accessibilityRole="button"
              disabled={busy}
              onPress={() => (confirmDelete ? run(onDelete) : setConfirmDelete(true))}
            >
              <Text style={styles.deleteText}>
                {confirmDelete ? '한 번 더 누르면 삭제돼요' : '삭제'}
              </Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const font = { fontFamily: 'Jua', color: INK };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  list: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 14,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 28,
    paddingVertical: 20,
    paddingHorizontal: 24,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  name: { ...font, flex: 1, fontSize: 28 },
  ages: { alignItems: 'flex-end', gap: 6 },
  korean: { ...font, fontSize: 60, lineHeight: 66 },
  unit: { ...font, fontSize: 32 },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 99,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  international: { ...font, fontSize: 22 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  cake: { width: 200, height: 200, borderRadius: 100, backgroundColor: '#FF6B57' },
  emptyText: { ...font, textAlign: 'center', fontSize: 22, lineHeight: 32 },
  footer: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  primary: { backgroundColor: INK, borderRadius: 99, padding: 18, alignItems: 'center' },
  primaryText: { ...font, color: '#fff', fontSize: 24 },
  overlay: {
    flex: 1,
    // 웹에서는 키보드가 화면을 덮으므로 입력창을 위쪽에 둔다.
    justifyContent: Platform.OS === 'web' ? 'flex-start' : 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(43,27,61,0.55)' },
  sheet: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#fff',
    borderRadius: 32,
    padding: 24,
    gap: 14,
  },
  title: { ...font, fontSize: 26, marginBottom: 4 },
  input: {
    ...font,
    width: '100%',
    backgroundColor: '#F3EFF7',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 22,
  },
  error: { ...font, color: '#B3261E', fontSize: 18 },
  delete: { padding: 10, alignItems: 'center' },
  deleteText: { ...font, color: '#B3261E', fontSize: 20 },
});
