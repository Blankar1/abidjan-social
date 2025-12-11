// app/components/AuthProvider.js - Contexte d'authentification global
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Crée le contexte d'authentification
const AuthContext = createContext(null);

// Hook personnalisé pour utiliser l'authentification
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
};

// Provider qui enveloppe l'application
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // État utilisateur connecté
  const [token, setToken] = useState(null); // État token JWT
  const [loading, setLoading] = useState(true); // État de chargement initial

  // Charge les données utilisateur au démarrage
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('token'); // Récupère le token stocké
        const storedUser = await AsyncStorage.getItem('user'); // Récupère les données utilisateur
        
        if (storedToken && storedUser) {
          setToken(storedToken); // Restaure le token
          setUser(JSON.parse(storedUser)); // Restaure l'utilisateur
        }
      } catch (error) {
        console.error('Erreur chargement données utilisateur:', error);
      } finally {
        setLoading(false); // Termine le chargement
      }
    };
    
    loadUserData();
  }, []);

  // Fonction de connexion (stocke les données)
  const login = async (userData, authToken) => {
    try {
      await AsyncStorage.setItem('token', authToken); // Sauvegarde le token
      await AsyncStorage.setItem('user', JSON.stringify(userData)); // Sauvegarde l'utilisateur
      setUser(userData); // Met à jour l'état utilisateur
      setToken(authToken); // Met à jour l'état token
    } catch (error) {
      console.error('Erreur sauvegarde données:', error);
    }
  };

  // Fonction de déconnexion (supprime les données)
  const logout = async () => {
    try {
      await AsyncStorage.removeItem('token'); // Supprime le token
      await AsyncStorage.removeItem('user'); // Supprime l'utilisateur
      setUser(null); // Réinitialise l'état utilisateur
      setToken(null); // Réinitialise l'état token
    } catch (error) {
      console.error('Erreur suppression données:', error);
    }
  };

  // Valeur fournie au contexte
  const value = {
    user,
    token,
    login,
    logout,
    loading,
    isAuthenticated: !!user // Boolean indiquant si l'utilisateur est connecté
  };

  return (
    <AuthContext.Provider value={value}>
      {children} {/* Rend les enfants avec le contexte */}
    </AuthContext.Provider>
  );
};

export default AuthContext;