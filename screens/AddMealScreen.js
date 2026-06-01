import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { saveMeal } from '../services/mealStorage';

const MONTHS_SHORT = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc'];
const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

function formatDateDisplay(d) {
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatTime(d) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function MacroBox({ label, value, unit, color }) {
  if (value == null) return null;
  return (
    <View style={[styles.macroBox, { borderTopColor: color }]}>
      <Text style={styles.macroValue}>
        {Math.round(value)}<Text style={styles.macroUnit}> {unit}</Text>
      </Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

export default function AddMealScreen({ route, navigation }) {
  const {
    foods: initialFoods = [],
    totals: initialTotals = {},
    occasion = null,
    imageUri = null,
  } = route.params ?? {};

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [detectedFoods, setDetectedFoods] = useState(
    initialFoods.map((f, i) => ({ id: `det_${i}`, name: f.name, calories: String(f.calories ?? '') }))
  );
  const [manualFoods, setManualFoods] = useState([]);
  const [showAddFood, setShowAddFood] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodCalories, setNewFoodCalories] = useState('');
  const [saving, setSaving] = useState(false);

  const computedKcal = useMemo(() => {
    return Math.round(
      [...detectedFoods, ...manualFoods].reduce((acc, f) => acc + (parseFloat(f.calories) || 0), 0)
    );
  }, [detectedFoods, manualFoods]);

  function updateDetected(id, field, value) {
    setDetectedFoods(prev => prev.map(f => (f.id === id ? { ...f, [field]: value } : f)));
  }

  function removeDetected(id) {
    setDetectedFoods(prev => prev.filter(f => f.id !== id));
  }

  function updateManual(id, field, value) {
    setManualFoods(prev => prev.map(f => (f.id === id ? { ...f, [field]: value } : f)));
  }

  function removeManual(id) {
    setManualFoods(prev => prev.filter(f => f.id !== id));
  }

  function confirmAddFood() {
    if (!newFoodName.trim()) return;
    setManualFoods(prev => [
      ...prev,
      { id: `man_${Date.now()}`, name: newFoodName.trim(), calories: newFoodCalories },
    ]);
    setNewFoodName('');
    setNewFoodCalories('');
    setShowAddFood(false);
  }

  async function handleSave() {
    if (!title.trim()) {
      Alert.alert('Titre requis', 'Veuillez saisir un titre pour ce repas.');
      return;
    }
    setSaving(true);
    try {
      await saveMeal({
        title: title.trim(),
        description: description.trim(),
        date: formatDateISO(date),
        time: formatTime(time),
        occasion,
        detectedFoods,
        manualFoods,
        totals: { ...initialTotals, kcal: computedKcal },
        imageUri,
      });
      navigation.goBack();
    } catch {
      Alert.alert('Erreur', "Impossible d'enregistrer le repas.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* ── Informations ── */}
        <Text style={styles.sectionTitle}>Informations</Text>
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Titre *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Nom du repas"
            placeholderTextColor="#BBBBBB"
          />
          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Description</Text>
          <TextInput
            style={[styles.input, styles.inputMulti]}
            value={description}
            onChangeText={setDescription}
            placeholder="Notes sur ce repas (optionnel)"
            placeholderTextColor="#BBBBBB"
            multiline
            numberOfLines={3}
          />
        </View>

        {/* ── Date & heure ── */}
        <Text style={styles.sectionTitle}>Date et heure</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.pickerRow} onPress={() => setShowDatePicker(v => !v)}>
            <Ionicons name="calendar-outline" size={20} color="#FF6B35" />
            <Text style={styles.pickerLabel}>Date</Text>
            <Text style={styles.pickerValue}>{formatDateDisplay(date)}</Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selected) => {
                if (Platform.OS === 'android') setShowDatePicker(false);
                if (selected) setDate(selected);
                if (event.type === 'dismissed') setShowDatePicker(false);
              }}
            />
          )}
          {Platform.OS === 'ios' && showDatePicker && (
            <TouchableOpacity style={styles.pickerDone} onPress={() => setShowDatePicker(false)}>
              <Text style={styles.pickerDoneText}>Valider</Text>
            </TouchableOpacity>
          )}

          <View style={styles.divider} />

          <TouchableOpacity style={styles.pickerRow} onPress={() => setShowTimePicker(v => !v)}>
            <Ionicons name="time-outline" size={20} color="#FF6B35" />
            <Text style={styles.pickerLabel}>Heure</Text>
            <Text style={styles.pickerValue}>{formatTime(time)}</Text>
          </TouchableOpacity>

          {showTimePicker && (
            <DateTimePicker
              value={time}
              mode="time"
              is24Hour
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selected) => {
                if (Platform.OS === 'android') setShowTimePicker(false);
                if (selected) setTime(selected);
                if (event.type === 'dismissed') setShowTimePicker(false);
              }}
            />
          )}
          {Platform.OS === 'ios' && showTimePicker && (
            <TouchableOpacity style={styles.pickerDone} onPress={() => setShowTimePicker(false)}>
              <Text style={styles.pickerDoneText}>Valider</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Aliments détectés ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Aliments</Text>
          <View style={styles.badgeTeal}>
            <Text style={styles.badgeText}>Détecté par l'IA</Text>
          </View>
        </View>
        <View style={styles.card}>
          {detectedFoods.length === 0 ? (
            <Text style={styles.emptyText}>Aucun aliment détecté</Text>
          ) : (
            detectedFoods.map(food => (
              <View key={food.id} style={styles.foodRowDetected}>
                <View style={styles.foodFields}>
                  <TextInput
                    style={styles.foodNameInput}
                    value={food.name}
                    onChangeText={v => updateDetected(food.id, 'name', v)}
                    placeholder="Aliment"
                    placeholderTextColor="#BBBBBB"
                  />
                  <View style={styles.caloriesRow}>
                    <TextInput
                      style={styles.caloriesInput}
                      value={food.calories}
                      onChangeText={v => updateDetected(food.id, 'calories', v)}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor="#BBBBBB"
                    />
                    <Text style={styles.kcalUnit}>kcal</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => removeDetected(food.id)} style={styles.deleteFoodBtn}>
                  <Ionicons name="close-circle" size={22} color="#FFAAAA" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* ── Aliments manuels ── */}
        {manualFoods.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Ajoutés manuellement</Text>
              <View style={styles.badgeOrange}>
                <Text style={styles.badgeText}>Manuel</Text>
              </View>
            </View>
            <View style={styles.card}>
              {manualFoods.map(food => (
                <View key={food.id} style={styles.foodRowManual}>
                  <View style={styles.foodFields}>
                    <TextInput
                      style={styles.foodNameInput}
                      value={food.name}
                      onChangeText={v => updateManual(food.id, 'name', v)}
                      placeholder="Aliment"
                      placeholderTextColor="#BBBBBB"
                    />
                    <View style={styles.caloriesRow}>
                      <TextInput
                        style={styles.caloriesInput}
                        value={food.calories}
                        onChangeText={v => updateManual(food.id, 'calories', v)}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor="#BBBBBB"
                      />
                      <Text style={styles.kcalUnit}>kcal</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => removeManual(food.id)} style={styles.deleteFoodBtn}>
                    <Ionicons name="close-circle" size={22} color="#FFAAAA" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </>
        )}

        {/* ── Ajout manuel ── */}
        {showAddFood ? (
          <View style={[styles.card, styles.addFoodCard]}>
            <Text style={styles.fieldLabel}>Nouvel aliment</Text>
            <TextInput
              style={styles.input}
              value={newFoodName}
              onChangeText={setNewFoodName}
              placeholder="Nom de l'aliment"
              placeholderTextColor="#BBBBBB"
              autoFocus
            />
            <View style={[styles.caloriesRow, { marginTop: 10 }]}>
              <TextInput
                style={[styles.caloriesInput, { flex: 1 }]}
                value={newFoodCalories}
                onChangeText={setNewFoodCalories}
                keyboardType="numeric"
                placeholder="Calories"
                placeholderTextColor="#BBBBBB"
              />
              <Text style={styles.kcalUnit}>kcal</Text>
            </View>
            <View style={styles.addFoodActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => { setShowAddFood(false); setNewFoodName(''); setNewFoodCalories(''); }}
              >
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={confirmAddFood}>
                <Text style={styles.confirmBtnText}>Ajouter</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.addFoodBtn} onPress={() => setShowAddFood(true)}>
            <Ionicons name="add-circle-outline" size={20} color="#FF6B35" />
            <Text style={styles.addFoodBtnText}>Ajouter un aliment manuellement</Text>
          </TouchableOpacity>
        )}

        {/* ── Résumé nutritionnel ── */}
        <Text style={styles.sectionTitle}>Résumé nutritionnel</Text>
        <View style={styles.card}>
          <View style={styles.macroGrid}>
            <MacroBox label="Calories"  value={computedKcal}       unit="kcal" color="#FF6B35" />
            <MacroBox label="Protéines" value={initialTotals.protein} unit="g" color="#4ECDC4" />
            <MacroBox label="Glucides"  value={initialTotals.carbs}   unit="g" color="#FFE66D" />
            <MacroBox label="Lipides"   value={initialTotals.fat}     unit="g" color="#A8E6CF" />
            <MacroBox label="Fibres"    value={initialTotals.fiber}   unit="g" color="#C3B1E1" />
            <MacroBox label="Sucres"    value={initialTotals.sugar}   unit="g" color="#FFB3BA" />
          </View>
        </View>

        {/* ── Sauvegarder ── */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>Enregistrer dans le calendrier</Text>
          }
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#F9F9F9',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
    marginTop: 24,
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#AAA',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1A1A2E',
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  inputMulti: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  pickerLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  pickerValue: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '500',
  },
  pickerDone: {
    alignItems: 'flex-end',
    paddingBottom: 6,
  },
  pickerDoneText: {
    color: '#FF6B35',
    fontWeight: '700',
    fontSize: 15,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 2,
  },
  badgeTeal: {
    backgroundColor: '#4ECDC420',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeOrange: {
    backgroundColor: '#FF6B3520',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyText: {
    color: '#CCC',
    textAlign: 'center',
    paddingVertical: 12,
    fontSize: 14,
  },
  foodRowDetected: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FFF8',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#4ECDC4',
  },
  foodRowManual: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B35',
  },
  foodFields: {
    flex: 1,
    gap: 6,
  },
  foodNameInput: {
    fontSize: 14,
    color: '#1A1A2E',
    fontWeight: '500',
    paddingVertical: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  caloriesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  caloriesInput: {
    fontSize: 13,
    color: '#666',
    paddingVertical: 2,
    minWidth: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  kcalUnit: {
    fontSize: 12,
    color: '#AAA',
  },
  deleteFoodBtn: {
    padding: 4,
    marginLeft: 8,
  },
  addFoodBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FF6B3550',
    borderStyle: 'dashed',
  },
  addFoodBtnText: {
    color: '#FF6B35',
    fontWeight: '600',
    fontSize: 14,
  },
  addFoodCard: {
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: '#FF6B3530',
  },
  addFoodActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#888',
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
  },
  confirmBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  macroBox: {
    width: '47%',
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    padding: 12,
    borderTopWidth: 4,
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  macroUnit: {
    fontSize: 12,
    fontWeight: '400',
    color: '#888',
  },
  macroLabel: {
    fontSize: 11,
    color: '#888',
    marginTop: 4,
  },
  saveBtn: {
    backgroundColor: '#FF6B35',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 24,
    shadowColor: '#FF6B35',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
