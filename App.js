import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import './firebaseConfig';

import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import HomeScreen from './screens/HomeScreen';
import AddMealScreen from './screens/AddMealScreen';
import CalendarScreen from './screens/CalendarScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#FF6B35',
        tabBarInactiveTintColor: '#AAAAAA',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#F0F0F0',
        },
        tabBarIcon: ({ focused, color, size }) => {
          const name = route.name === 'Scanner'
            ? (focused ? 'scan' : 'scan-outline')
            : (focused ? 'calendar' : 'calendar-outline');
          return <Ionicons name={name} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Scanner" component={HomeScreen} />
      <Tab.Screen name="Calendrier" component={CalendarScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login"    component={LoginScreen}    options={{ title: 'Connexion' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Inscription' }} />
        <Stack.Screen name="Main"     component={MainTabs}       options={{ headerShown: false }} />
        <Stack.Screen
          name="AddMeal"
          component={AddMealScreen}
          options={{
            title: 'Ajouter au calendrier',
            headerStyle: { backgroundColor: '#fff' },
            headerTintColor: '#FF6B35',
            headerTitleStyle: { fontWeight: '700', color: '#1A1A2E' },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
