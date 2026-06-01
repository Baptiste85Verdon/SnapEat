import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@snapeat_meals';

export async function getMeals() {
  try {
    const json = await AsyncStorage.getItem(KEY);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

export async function saveMeal(meal) {
  const meals = await getMeals();
  const newMeal = { ...meal, id: `meal_${Date.now()}` };
  await AsyncStorage.setItem(KEY, JSON.stringify([...meals, newMeal]));
  return newMeal;
}

export async function deleteMeal(id) {
  const meals = await getMeals();
  await AsyncStorage.setItem(KEY, JSON.stringify(meals.filter(m => m.id !== id)));
}

export async function updateMeal(id, updates) {
  const meals = await getMeals();
  const updated = meals.map(m => (m.id === id ? { ...m, ...updates } : m));
  await AsyncStorage.setItem(KEY, JSON.stringify(updated));
}
