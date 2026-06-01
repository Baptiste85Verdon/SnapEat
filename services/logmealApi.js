const API_TOKEN = process.env.EXPO_PUBLIC_LOGMEAL_API_KEY;
const BASE_URL = 'https://api.logmeal.com/v2';

export async function recognizeFood(imageUri) {
  const formData = new FormData();
  formData.append('image', {
    uri: imageUri,
    type: 'image/jpeg',
    name: 'food.jpg',
  });

  const response = await fetch(`${BASE_URL}/image/segmentation/complete`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`LogMeal error ${response.status}: ${text}`);
  }

  return response.json();
}

export async function getNutritionalInfo(imageId) {
  const response = await fetch(`${BASE_URL}/nutrition/recipe/nutritionalInfo`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ imageId }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`LogMeal nutrition error ${response.status}: ${text}`);
  }

  return response.json();
}
