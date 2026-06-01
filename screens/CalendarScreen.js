import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { deleteMeal, getMeals } from '../services/mealStorage';

const { width: SW } = Dimensions.get('window');

const MONTHS_FR = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const MONTHS_SHORT = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
const DAYS_MIN = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const HOUR_H = 60;
const START_H = 6;
const END_H = 23;

const CELL_W = Math.floor((SW - 24) / 7);
const YEAR_CARD_W = Math.floor((SW - 40) / 3);
const YEAR_DAY_W = Math.floor((YEAR_CARD_W - 20) / 7);

// ── Helpers ──────────────────────────────────────────────────────────────────

function toISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function firstDayOffset(y, m) { const d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d - 1; }

function mealColor(time) {
  if (!time) return '#4ECDC4';
  const h = parseInt(time.split(':')[0], 10);
  if (h < 11) return '#FFE66D';
  if (h < 15) return '#4ECDC4';
  if (h < 19) return '#A8E6CF';
  return '#FF6B35';
}

function sortByTime(meals) {
  return [...meals].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}

// ── CalendarScreen ────────────────────────────────────────────────────────────

export default function CalendarScreen() {
  const [view, setView] = useState('week');
  const [current, setCurrent] = useState(new Date());
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMeals().then(data => { if (active) { setMeals(data); setLoading(false); } });
      return () => { active = false; };
    }, [])
  );

  async function handleDelete(id) {
    Alert.alert('Supprimer', 'Supprimer ce repas définitivement ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => {
          await deleteMeal(id);
          setDetail(null);
          setMeals(await getMeals());
        },
      },
    ]);
  }

  function go(dir) {
    const d = new Date(current);
    const delta = dir === 'prev' ? -1 : 1;
    if (view === 'day')   d.setDate(d.getDate() + delta);
    if (view === 'week')  d.setDate(d.getDate() + delta * 7);
    if (view === 'month') d.setMonth(d.getMonth() + delta);
    if (view === 'year')  d.setFullYear(d.getFullYear() + delta);
    setCurrent(d);
  }

  function navTitle() {
    if (view === 'day') {
      const days = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
      return `${days[current.getDay()]} ${current.getDate()} ${MONTHS_SHORT[current.getMonth()]} ${current.getFullYear()}`;
    }
    if (view === 'week') {
      const mon = getMonday(current);
      const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      if (mon.getMonth() === sun.getMonth()) {
        return `${mon.getDate()} – ${sun.getDate()} ${MONTHS_SHORT[mon.getMonth()]} ${mon.getFullYear()}`;
      }
      return `${mon.getDate()} ${MONTHS_SHORT[mon.getMonth()]} – ${sun.getDate()} ${MONTHS_SHORT[sun.getMonth()]}`;
    }
    if (view === 'month') return `${MONTHS_FR[current.getMonth()]} ${current.getFullYear()}`;
    return String(current.getFullYear());
  }

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      {/* View mode tabs */}
      <View style={s.viewTabs}>
        {[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois'], ['year', 'Année']].map(([v, label]) => (
          <TouchableOpacity key={v} style={[s.viewTab, view === v && s.viewTabOn]} onPress={() => setView(v)}>
            <Text style={[s.viewTabTxt, view === v && s.viewTabTxtOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Navigation bar */}
      <View style={s.navBar}>
        <TouchableOpacity style={s.navArrow} onPress={() => go('prev')}>
          <Ionicons name="chevron-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setCurrent(new Date())}>
          <Text style={s.navTitle}>{navTitle()}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.navArrow} onPress={() => go('next')}>
          <Ionicons name="chevron-forward" size={22} color="#1A1A2E" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      {view === 'day'   && <DayView   date={current} meals={meals} onSelect={setDetail} />}
      {view === 'week'  && <WeekView  date={current} meals={meals} onSelect={setDetail} />}
      {view === 'month' && (
        <MonthView
          date={current} meals={meals} onSelect={setDetail}
          onDrillDay={d => { setCurrent(d); setView('day'); }}
        />
      )}
      {view === 'year'  && (
        <YearView
          date={current} meals={meals}
          onDrillMonth={d => { setCurrent(d); setView('month'); }}
        />
      )}

      {detail && <MealDetailModal meal={detail} onClose={() => setDetail(null)} onDelete={handleDelete} />}
    </SafeAreaView>
  );
}

// ── DayView ───────────────────────────────────────────────────────────────────

function DayView({ date, meals, onSelect }) {
  const dateStr = toISO(date);
  const dayMeals = sortByTime(meals.filter(m => m.date === dateStr));
  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
  const totalH = (END_H - START_H) * HOUR_H;

  return (
    <ScrollView style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', paddingBottom: 24 }}>
        {/* Hour labels */}
        <View style={{ width: 48 }}>
          {hours.map(h => (
            <View key={h} style={{ height: HOUR_H, justifyContent: 'flex-start', paddingTop: 4, paddingRight: 8 }}>
              <Text style={s.hourLabel}>{String(h).padStart(2, '0')}:00</Text>
            </View>
          ))}
        </View>

        {/* Grid + meals */}
        <View style={{ flex: 1, height: totalH, position: 'relative' }}>
          {hours.map(h => (
            <View
              key={h}
              style={{
                position: 'absolute',
                top: (h - START_H) * HOUR_H,
                left: 0, right: 0, height: 1,
                backgroundColor: '#F0F0F0',
              }}
            />
          ))}

          {dayMeals.length === 0 && (
            <View style={s.emptyDay}>
              <Ionicons name="restaurant-outline" size={32} color="#DDD" />
              <Text style={s.emptyDayTxt}>Aucun repas ce jour</Text>
            </View>
          )}

          {dayMeals.map(meal => {
            const [hh, mm] = (meal.time || '12:00').split(':').map(Number);
            const top = Math.max(0, (hh - START_H + mm / 60) * HOUR_H);
            const inRange = hh >= START_H && hh < END_H;
            if (!inRange) return null;
            return (
              <TouchableOpacity
                key={meal.id}
                style={[s.dayMealCard, { top, backgroundColor: mealColor(meal.time) }]}
                onPress={() => onSelect(meal)}
                activeOpacity={0.8}
              >
                <Text style={s.dayMealTime}>{meal.time}</Text>
                <Text style={s.dayMealTitle} numberOfLines={1}>{meal.title}</Text>
                {meal.totals?.kcal != null && (
                  <Text style={s.dayMealKcal}>{Math.round(meal.totals.kcal)} kcal</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

// ── WeekView ──────────────────────────────────────────────────────────────────

function WeekView({ date, meals, onSelect }) {
  const monday = getMonday(date);
  const todayStr = toISO(new Date());
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', padding: 10, gap: 8 }}>
        {days.map((day, i) => {
          const dateStr = toISO(day);
          const dayMeals = sortByTime(meals.filter(m => m.date === dateStr));
          const isToday = dateStr === todayStr;
          return (
            <View key={i} style={s.weekCol}>
              <View style={[s.weekDayHeader, isToday && s.weekDayHeaderToday]}>
                <Text style={[s.weekDayName, isToday && s.weekDayNameToday]}>{DAYS_SHORT[i]}</Text>
                <Text style={[s.weekDayNum, isToday && s.weekDayNumToday]}>{day.getDate()}</Text>
              </View>
              {dayMeals.length === 0 ? (
                <View style={s.weekEmpty}>
                  <Text style={s.weekEmptyTxt}>—</Text>
                </View>
              ) : (
                dayMeals.map(meal => (
                  <TouchableOpacity
                    key={meal.id}
                    style={[s.weekMealCard, { borderTopColor: mealColor(meal.time) }]}
                    onPress={() => onSelect(meal)}
                    activeOpacity={0.8}
                  >
                    <Text style={s.weekMealTime}>{meal.time}</Text>
                    <Text style={s.weekMealTitle} numberOfLines={2}>{meal.title}</Text>
                    {meal.totals?.kcal != null && (
                      <Text style={s.weekMealKcal}>{Math.round(meal.totals.kcal)} kcal</Text>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ── MonthView ─────────────────────────────────────────────────────────────────

function MonthView({ date, meals, onSelect, onDrillDay }) {
  const [selectedStr, setSelectedStr] = useState(null);
  const y = date.getFullYear();

  useEffect(() => { setSelectedStr(null); }, [y, date.getMonth()]);
  const m = date.getMonth();
  const dim = daysInMonth(y, m);
  const offset = firstDayOffset(y, m);
  const todayStr = toISO(new Date());

  const totalCells = Math.ceil((offset + dim) / 7) * 7;
  const cells = Array.from({ length: totalCells }, (_, i) => {
    const n = i - offset + 1;
    return (n >= 1 && n <= dim) ? n : null;
  });

  const selMeals = useMemo(
    () => selectedStr ? sortByTime(meals.filter(meal => meal.date === selectedStr)) : [],
    [selectedStr, meals]
  );

  function handleDay(n) {
    const str = `${y}-${String(m + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
    setSelectedStr(str === selectedStr ? null : str);
  }

  return (
    <ScrollView style={{ flex: 1 }}>
      {/* Weekday headers */}
      <View style={s.monthDaysRow}>
        {DAYS_MIN.map((d, i) => (
          <View key={i} style={{ width: CELL_W, alignItems: 'center' }}>
            <Text style={s.monthDayName}>{d}</Text>
          </View>
        ))}
      </View>

      {/* Calendar grid */}
      <View style={s.monthGrid}>
        {cells.map((n, i) => {
          if (!n) return <View key={i} style={{ width: CELL_W, height: 52 }} />;
          const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
          const cellMeals = meals.filter(mx => mx.date === dateStr);
          const isToday = dateStr === todayStr;
          const isSel = dateStr === selectedStr;
          return (
            <TouchableOpacity key={i} style={{ width: CELL_W, height: 52, alignItems: 'center', paddingTop: 6 }} onPress={() => handleDay(n)}>
              <View style={[s.monthDayCircle, isToday && s.monthDayToday, isSel && s.monthDaySel]}>
                <Text style={[s.monthDayNum, isToday && s.monthDayNumToday, isSel && s.monthDayNumSel]}>{n}</Text>
              </View>
              {cellMeals.length > 0 && (
                <View style={{ flexDirection: 'row', gap: 2, marginTop: 2 }}>
                  {cellMeals.slice(0, 3).map((mx, di) => (
                    <View key={di} style={[s.mealDot, { backgroundColor: mealColor(mx.time) }]} />
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Selected day detail */}
      {selectedStr && (
        <View style={s.monthDetail}>
          <View style={s.monthDetailHeader}>
            <Text style={s.monthDetailTitle}>
              {new Date(selectedStr + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>
            <TouchableOpacity onPress={() => onDrillDay(new Date(selectedStr + 'T12:00:00'))}>
              <Text style={s.monthDetailLink}>Vue jour</Text>
            </TouchableOpacity>
          </View>
          {selMeals.length === 0 ? (
            <Text style={s.emptyDayTxt}>Aucun repas ce jour</Text>
          ) : (
            selMeals.map(meal => (
              <TouchableOpacity key={meal.id} style={[s.monthMealRow, { borderLeftColor: mealColor(meal.time) }]} onPress={() => onSelect(meal)}>
                <View style={{ flex: 1 }}>
                  <Text style={s.monthMealTitle}>{meal.title}</Text>
                  <Text style={s.monthMealTime}>{meal.time}</Text>
                </View>
                {meal.totals?.kcal != null && (
                  <Text style={s.monthMealKcal}>{Math.round(meal.totals.kcal)} kcal</Text>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

// ── YearView ──────────────────────────────────────────────────────────────────

function YearView({ date, meals, onDrillMonth }) {
  const year = date.getFullYear();
  return (
    <ScrollView style={{ flex: 1 }}>
      <View style={s.yearGrid}>
        {MONTHS_FR.map((name, mi) => {
          const monthMeals = meals.filter(m => {
            const [y, mo] = m.date.split('-');
            return parseInt(y) === year && parseInt(mo) === mi + 1;
          });
          const mealDays = new Set(monthMeals.map(m => parseInt(m.date.split('-')[2])));
          const dim = daysInMonth(year, mi);
          const offset = firstDayOffset(year, mi);

          return (
            <TouchableOpacity
              key={mi}
              style={s.yearCard}
              onPress={() => onDrillMonth(new Date(year, mi, 1))}
              activeOpacity={0.8}
            >
              <Text style={s.yearMonthName}>{name}</Text>
              <View style={s.yearMiniGrid}>
                {Array.from({ length: offset }, (_, i) => (
                  <View key={`o${i}`} style={{ width: YEAR_DAY_W, height: YEAR_DAY_W }} />
                ))}
                {Array.from({ length: dim }, (_, i) => {
                  const hasMeal = mealDays.has(i + 1);
                  return (
                    <View
                      key={i}
                      style={[
                        s.yearDayDot,
                        { width: YEAR_DAY_W, height: YEAR_DAY_W },
                        hasMeal && s.yearDayDotOn,
                      ]}
                    />
                  );
                })}
              </View>
              <Text style={s.yearMealCount}>{monthMeals.length} repas</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ── MealDetailModal ───────────────────────────────────────────────────────────

function MealDetailModal({ meal, onClose, onDelete }) {
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={s.modal}>
        <View style={s.modalHandle} />
        <View style={s.modalHeader}>
          <Text style={s.modalTitle} numberOfLines={1}>{meal.title}</Text>
          <TouchableOpacity onPress={onClose} style={s.modalClose}>
            <Ionicons name="close" size={24} color="#555" />
          </TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          {/* Meta */}
          <View style={s.metaRow}>
            <Ionicons name="calendar-outline" size={15} color="#999" />
            <Text style={s.metaTxt}>
              {new Date(meal.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
          </View>
          <View style={s.metaRow}>
            <Ionicons name="time-outline" size={15} color="#999" />
            <Text style={s.metaTxt}>{meal.time}</Text>
          </View>
          {meal.occasion ? (
            <View style={s.metaRow}>
              <Ionicons name="restaurant-outline" size={15} color="#999" />
              <Text style={[s.metaTxt, { textTransform: 'capitalize' }]}>{meal.occasion}</Text>
            </View>
          ) : null}
          {meal.description ? (
            <Text style={s.detailDesc}>{meal.description}</Text>
          ) : null}

          {/* Detected foods */}
          {meal.detectedFoods?.length > 0 && (
            <View style={{ marginTop: 20 }}>
              <View style={s.detailSecHeader}>
                <Text style={s.detailSecTitle}>Aliments détectés</Text>
                <View style={s.badgeTeal}><Text style={s.badgeTxt}>IA</Text></View>
              </View>
              {meal.detectedFoods.map((f, i) => (
                <View key={i} style={s.detailFoodDetected}>
                  <Text style={s.detailFoodName}>{f.name}</Text>
                  {f.calories != null && f.calories !== '' && (
                    <Text style={s.detailFoodKcal}>{Math.round(f.calories)} kcal</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Manual foods */}
          {meal.manualFoods?.length > 0 && (
            <View style={{ marginTop: 20 }}>
              <View style={s.detailSecHeader}>
                <Text style={s.detailSecTitle}>Ajoutés manuellement</Text>
                <View style={s.badgeOrange}><Text style={s.badgeTxt}>Manuel</Text></View>
              </View>
              {meal.manualFoods.map((f, i) => (
                <View key={i} style={s.detailFoodManual}>
                  <Text style={s.detailFoodName}>{f.name}</Text>
                  {f.calories != null && f.calories !== '' && (
                    <Text style={s.detailFoodKcal}>{Math.round(f.calories)} kcal</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Nutritional summary */}
          {meal.totals && (
            <View style={{ marginTop: 20 }}>
              <Text style={s.detailSecTitle}>Valeurs nutritionnelles</Text>
              <View style={s.macroRow}>
                <MacroChip label="Calories"  value={meal.totals.kcal}    unit="kcal" color="#FF6B35" />
                <MacroChip label="Protéines" value={meal.totals.protein} unit="g"    color="#4ECDC4" />
                <MacroChip label="Glucides"  value={meal.totals.carbs}   unit="g"    color="#FFE66D" />
                <MacroChip label="Lipides"   value={meal.totals.fat}     unit="g"    color="#A8E6CF" />
                <MacroChip label="Fibres"    value={meal.totals.fiber}   unit="g"    color="#C3B1E1" />
                <MacroChip label="Sucres"    value={meal.totals.sugar}   unit="g"    color="#FFB3BA" />
              </View>
            </View>
          )}

          <TouchableOpacity style={s.deleteBtn} onPress={() => onDelete(meal.id)}>
            <Ionicons name="trash-outline" size={17} color="#FF3B30" />
            <Text style={s.deleteBtnTxt}>Supprimer ce repas</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

function MacroChip({ label, value, unit, color }) {
  if (value == null) return null;
  return (
    <View style={[s.macroChip, { borderTopColor: color }]}>
      <Text style={s.macroChipVal}>{Math.round(value)}</Text>
      <Text style={s.macroChipUnit}>{unit}</Text>
      <Text style={s.macroChipLabel}>{label}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F9F9F9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // View tabs
  viewTabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingHorizontal: 8,
  },
  viewTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  viewTabOn: {
    borderBottomWidth: 2,
    borderBottomColor: '#FF6B35',
  },
  viewTabTxt: { fontSize: 13, color: '#999', fontWeight: '600' },
  viewTabTxtOn: { color: '#FF6B35' },

  // Nav bar
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  navArrow: { padding: 8 },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A2E',
  },

  // Day view
  hourLabel: { fontSize: 11, color: '#BBB', textAlign: 'right' },
  dayMealCard: {
    position: 'absolute',
    left: 4,
    right: 4,
    borderRadius: 8,
    padding: 8,
    minHeight: 40,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  dayMealTime: { fontSize: 10, color: '#555', fontWeight: '600' },
  dayMealTitle: { fontSize: 13, color: '#1A1A2E', fontWeight: '700', marginTop: 1 },
  dayMealKcal: { fontSize: 11, color: '#666', marginTop: 2 },
  emptyDay: { flex: 1, justifyContent: 'center', alignItems: 'center', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  emptyDayTxt: { color: '#CCC', fontSize: 13, marginTop: 8 },

  // Week view
  weekCol: { width: 140 },
  weekDayHeader: {
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  weekDayHeaderToday: { backgroundColor: '#FF6B3515', borderColor: '#FF6B3540' },
  weekDayName: { fontSize: 11, color: '#AAA', fontWeight: '700', textTransform: 'uppercase' },
  weekDayNameToday: { color: '#FF6B35' },
  weekDayNum: { fontSize: 22, fontWeight: '700', color: '#1A1A2E', marginTop: 2 },
  weekDayNumToday: { color: '#FF6B35' },
  weekMealCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  weekMealTime: { fontSize: 10, color: '#AAA', fontWeight: '600' },
  weekMealTitle: { fontSize: 13, color: '#1A1A2E', fontWeight: '700', marginTop: 2 },
  weekMealKcal: { fontSize: 11, color: '#888', marginTop: 3 },
  weekEmpty: { alignItems: 'center', paddingTop: 16 },
  weekEmptyTxt: { color: '#DDD', fontSize: 18 },

  // Month view
  monthDaysRow: { flexDirection: 'row', paddingHorizontal: 12, marginTop: 8, marginBottom: 2 },
  monthDayName: { fontSize: 11, color: '#BBB', fontWeight: '700', textTransform: 'uppercase' },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12 },
  monthDayCircle: {
    width: 30, height: 30, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center',
  },
  monthDayToday: { backgroundColor: '#FF6B3520' },
  monthDaySel: { backgroundColor: '#FF6B35' },
  monthDayNum: { fontSize: 14, color: '#1A1A2E', fontWeight: '500' },
  monthDayNumToday: { color: '#FF6B35', fontWeight: '700' },
  monthDayNumSel: { color: '#fff', fontWeight: '700' },
  mealDot: { width: 5, height: 5, borderRadius: 3 },
  monthDetail: {
    margin: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  monthDetailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  monthDetailTitle: { fontSize: 14, fontWeight: '700', color: '#1A1A2E', flex: 1 },
  monthDetailLink: { fontSize: 13, color: '#FF6B35', fontWeight: '600' },
  monthMealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FAFAFA',
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 3,
  },
  monthMealTitle: { fontSize: 14, fontWeight: '700', color: '#1A1A2E' },
  monthMealTime: { fontSize: 12, color: '#AAA', marginTop: 2 },
  monthMealKcal: { fontSize: 14, fontWeight: '600', color: '#FF6B35' },

  // Year view
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 8 },
  yearCard: {
    width: YEAR_CARD_W,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  yearMonthName: { fontSize: 13, fontWeight: '700', color: '#1A1A2E', marginBottom: 8 },
  yearMiniGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  yearDayDot: {
    borderRadius: 2,
    backgroundColor: '#F0F0F0',
  },
  yearDayDotOn: { backgroundColor: '#FF6B35' },
  yearMealCount: { fontSize: 10, color: '#AAA', marginTop: 8, fontWeight: '600' },

  // Modal
  modal: { flex: 1, backgroundColor: '#F9F9F9' },
  modalHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: '#DDD',
    alignSelf: 'center',
    marginTop: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#fff',
  },
  modalTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  modalClose: { padding: 4, marginLeft: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  metaTxt: { fontSize: 14, color: '#666' },
  detailDesc: {
    marginTop: 12, padding: 12,
    backgroundColor: '#fff', borderRadius: 10,
    fontSize: 14, color: '#555', lineHeight: 20,
  },
  detailSecHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  detailSecTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  badgeTeal: { backgroundColor: '#4ECDC420', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeOrange: { backgroundColor: '#FF6B3520', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeTxt: { fontSize: 10, fontWeight: '700', color: '#666', textTransform: 'uppercase', letterSpacing: 0.5 },
  detailFoodDetected: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0FFF8',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#4ECDC4',
  },
  detailFoodManual: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#FF6B35',
  },
  detailFoodName: { fontSize: 14, color: '#333', flex: 1, marginRight: 8 },
  detailFoodKcal: { fontSize: 13, color: '#888', fontWeight: '600' },
  macroRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  macroChip: {
    width: '30%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    borderTopWidth: 3,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  macroChipVal: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  macroChipUnit: { fontSize: 11, color: '#AAA' },
  macroChipLabel: { fontSize: 10, color: '#AAA', marginTop: 2 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF3B3030',
    backgroundColor: '#FFF5F5',
  },
  deleteBtnTxt: { color: '#FF3B30', fontWeight: '700', fontSize: 14 },
});
