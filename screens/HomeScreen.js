import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { getNutritionalInfo, recognizeFood } from '../services/logmealApi';

async function compressImage(uri) {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 800 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  );
  return result.uri;
}

async function translateToFrench(names) {
  const results = await Promise.all(
    names.map(async (name) => {
      try {
        const res = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(name)}&langpair=en|fr`
        );
        const json = await res.json();
        return json.responseData?.translatedText ?? name;
      } catch {
        return name;
      }
    })
  );
  return results;
}

export default function HomeScreen() {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [foods, setFoods] = useState([]);
  const [totals, setTotals] = useState(null);
  const [occasion, setOccasion] = useState(null);

  async function pickImage(fromCamera) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission refusée', 'Active les permissions dans les réglages.');
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });

    if (!result.canceled) {
      const compressed = await compressImage(result.assets[0].uri);
      await analyzeImage(compressed);
    }
  }

  async function analyzeImage(uri) {
    setImage(uri);
    setFoods([]);
    setTotals(null);
    setOccasion(null);
    setLoading(true);

    try {
      const recognition = await recognizeFood(uri);
      const imageId = recognition.imageId ?? recognition.image_id;
      if (!imageId) throw new Error('Aucun aliment reconnu dans cette photo.');

      setOccasion(recognition.occasion ?? null);

      const nutri = await getNutritionalInfo(imageId);

      const names = nutri.foodName ?? [];
      const items = nutri.nutritional_info_per_item ?? [];

      const translatedNames = await translateToFrench(names);

      setFoods(
        translatedNames.map((name, i) => ({
          name,
          calories: items[i]?.nutritional_info?.calories ?? null,
        }))
      );

      const n = nutri.nutritional_info?.totalNutrients;
      setTotals({
        kcal:    n?.ENERC_KCAL?.quantity ?? nutri.nutritional_info?.calories ?? 0,
        protein: n?.PROCNT?.quantity  ?? 0,
        carbs:   n?.CHOCDF?.quantity  ?? 0,
        fat:     n?.FAT?.quantity     ?? 0,
        fiber:   n?.FIBTG?.quantity   ?? 0,
        sugar:   n?.SUGAR?.quantity   ?? 0,
      });
    } catch (err) {
      Alert.alert('Erreur', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Scanner un repas</Text>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.btn} onPress={() => pickImage(true)}>
          <Text style={styles.btnText}>Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={() => pickImage(false)}>
          <Text style={styles.btnText}>Galerie</Text>
        </TouchableOpacity>
      </View>

      {image && (
        <Image source={{ uri: image }} style={styles.preview} resizeMode="cover" />
      )}

      {loading && (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#FF6B35" />
          <Text style={styles.loadingText}>Analyse en cours…</Text>
        </View>
      )}

      {!loading && foods.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Aliments détectés</Text>
            {occasion && (
              <Text style={styles.badge}>{occasion}</Text>
            )}
          </View>
          {foods.map((item, i) => (
            <View key={i} style={styles.foodRow}>
              <Text style={styles.foodName}>{item.name}</Text>
              {item.calories != null && (
                <Text style={styles.foodKcal}>{Math.round(item.calories)} kcal</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {!loading && totals && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Valeurs nutritionnelles totales</Text>
          <View style={styles.macroGrid}>
            <MacroBox label="Calories"  value={totals.kcal}    unit="kcal" color="#FF6B35" />
            <MacroBox label="Protéines" value={totals.protein} unit="g"    color="#4ECDC4" />
            <MacroBox label="Glucides"  value={totals.carbs}   unit="g"    color="#FFE66D" />
            <MacroBox label="Lipides"   value={totals.fat}     unit="g"    color="#A8E6CF" />
            <MacroBox label="Fibres"    value={totals.fiber}   unit="g"    color="#C3B1E1" />
            <MacroBox label="Sucres"    value={totals.sugar}   unit="g"    color="#FFB3BA" />
          </View>
        </View>
      )}

      {!loading && !image && (
        <Text style={styles.hint}>Prends ou choisis une photo de ton repas pour l'analyser.</Text>
      )}
    </ScrollView>
  );
}

function MacroBox({ label, value, unit, color }) {
  return (
    <View style={[styles.macroBox, { borderTopColor: color }]}>
      <Text style={styles.macroValue}>
        {Math.round(value)}
        <Text style={styles.macroUnit}> {unit}</Text>
      </Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    flexGrow: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 20,
    color: '#1A1A2E',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  btn: {
    backgroundColor: '#FF6B35',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  btnSecondary: {
    backgroundColor: '#4ECDC4',
  },
  btnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  preview: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    marginBottom: 20,
  },
  loadingBox: {
    alignItems: 'center',
    marginVertical: 20,
    gap: 10,
  },
  loadingText: {
    color: '#666',
    fontSize: 15,
  },
  card: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  badge: {
    backgroundColor: '#FF6B3520',
    color: '#FF6B35',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    textTransform: 'capitalize',
    overflow: 'hidden',
  },
  foodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  foodName: {
    fontSize: 15,
    color: '#333',
    textTransform: 'capitalize',
    flex: 1,
    marginRight: 8,
  },
  foodKcal: {
    fontSize: 13,
    color: '#888',
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
    marginTop: 4,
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
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  macroUnit: {
    fontSize: 13,
    fontWeight: '400',
    color: '#888',
  },
  macroLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  hint: {
    color: '#AAA',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
    lineHeight: 22,
  },
});
