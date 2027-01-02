import { Jua_400Regular } from '@expo-google-fonts/jua/400Regular';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useState } from 'react';
import {
  AppState,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, type EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatBirthInput, getAges, validateBirth } from './age';
import { type Entry, parseShareText, toShareText } from './share';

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
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => setPeople(json ? JSON.parse(json) : []))
      .catch(() => setLoadFailed(true));
  }, []);

  const save = async (next: Person[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setPeople(next);
    setDraft(null);
    setSharing(false);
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
              <View style={styles.who}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.birth}>{item.birth.replaceAll('-', '.')}</Text>
              </View>
              <Text style={styles.korean}>
                {ages.korean}
                <Text style={styles.unit}>살</Text>
              </Text>
              <Text style={styles.international}>만 {ages.international}세</Text>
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
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable
            style={({ pressed }) => [styles.primary, styles.grow, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={() => setDraft({ id: null, name: '', birth: '' })}
          >
            <Text style={styles.primaryText}>추가</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityHint="목록 내보내기와 가져오기"
            onPress={() => setSharing(true)}
          >
            <Text style={styles.secondaryText}>공유</Text>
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
      {people && sharing && (
        <ShareForm
          people={people}
          insets={insets}
          onClose={() => setSharing(false)}
          onImport={(entries) =>
            save([...people, ...entries.map((e, i) => ({ ...e, id: `${Date.now()}-${i}` }))])
          }
        />
      )}
    </View>
  );
}

type SheetProps = { insets: EdgeInsets; onClose: () => void; children: ReactNode };

function Sheet({ insets, onClose, children }: SheetProps) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.overlay, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
      >
        <Pressable style={styles.backdrop} accessibilityLabel="닫기" onPress={onClose} />
        <View style={styles.sheet}>{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type ShareFormProps = {
  people: Person[];
  insets: EdgeInsets;
  onClose: () => void;
  onImport: (entries: Entry[]) => Promise<void>;
};

function ShareForm({ people, insets, onClose, onImport }: ShareFormProps) {
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const entries = parseShareText(text, people, new Date());

  const send = async () => {
    const message = toShareText(people);
    setNotice(null);
    setError(null);
    try {
      // 공유 창이 없는 브라우저에서는 복사로 대신한다.
      if (Platform.OS === 'web' && !navigator.share) {
        await navigator.clipboard.writeText(message);
        setNotice('목록을 복사했어요. 메신저에 붙여넣어 보내세요.');
      } else {
        await Share.share({ message });
      }
    } catch (e) {
      // 웹에서 공유 창을 그냥 닫으면 AbortError가 난다.
      if (!(e instanceof Error && e.name === 'AbortError')) {
        setError('내보내지 못했어요. 다시 시도해 주세요.');
      }
    }
  };

  const receive = async () => {
    setNotice(null);
    if (!entries.length) {
      setError('새로 등록할 사람이 없어요. 받은 메시지를 그대로 붙여넣어 주세요.');
      return;
    }
    setBusy(true);
    try {
      await onImport(entries);
    } catch {
      setError('저장하지 못했어요. 다시 시도해 주세요.');
      setBusy(false);
    }
  };

  return (
    <Sheet insets={insets} onClose={onClose}>
      {people.length > 0 && (
        <>
          <Text style={styles.title}>내보내기</Text>
          <Pressable
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={send}
          >
            <Text style={styles.primaryText}>{people.length}명 모두 보내기</Text>
          </Pressable>
        </>
      )}
      <Text style={styles.title}>가져오기</Text>
      <TextInput
        style={[styles.input, styles.paste]}
        value={text}
        onChangeText={(t) => {
          setText(t);
          setError(null);
        }}
        placeholder="받은 메시지를 여기에 붙여넣으세요"
        placeholderTextColor="#75697F"
        accessibilityLabel="받은 메시지"
        multiline
      />
      {notice && <Text style={styles.notice}>{notice}</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable
        style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
        accessibilityRole="button"
        disabled={busy}
        onPress={receive}
      >
        <Text style={styles.secondaryText}>
          {entries.length ? `${entries.length}명 등록` : '등록'}
        </Text>
      </Pressable>
    </Sheet>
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
    <Sheet insets={insets} onClose={onClose}>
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
    </Sheet>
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  who: { flex: 1 },
  name: { ...font, fontSize: 18, lineHeight: 22 },
  birth: { ...font, fontSize: 13, lineHeight: 16 },
  korean: { ...font, fontSize: 30, lineHeight: 36 },
  unit: { ...font, fontSize: 18 },
  international: { ...font, minWidth: 64, textAlign: 'right', fontSize: 18 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  cake: { width: 200, height: 200, borderRadius: 100, backgroundColor: '#FF6B57' },
  emptyText: { ...font, textAlign: 'center', fontSize: 22, lineHeight: 32 },
  footer: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  primary: { backgroundColor: INK, borderRadius: 99, padding: 14, alignItems: 'center' },
  primaryText: { ...font, color: '#fff', fontSize: 20 },
  grow: { flex: 1 },
  secondary: {
    backgroundColor: '#E9E1F2',
    borderRadius: 99,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  secondaryText: { ...font, fontSize: 20 },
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
  paste: { height: 120, fontSize: 18, textAlignVertical: 'top' },
  notice: { ...font, fontSize: 18 },
  error: { ...font, color: '#B3261E', fontSize: 18 },
  delete: { padding: 10, alignItems: 'center' },
  deleteText: { ...font, color: '#B3261E', fontSize: 20 },
});
