// app/index.js - Page d'accueil avec liste des événements
import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { useAuth } from './components/AuthProvider';
import EventCard from './components/EventCard';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();

  // Récupère les événements depuis l'API
  const fetchEvents = async () => {
    try {
      const response = await fetch('http://VOTRE_IP:5000/api/events');
      const data = await response.json();
      
      if (data.success) {
        setEvents(data.events); // Met à jour la liste des événements
        setError(null);
      } else {
        setError(data.error || 'Erreur de chargement');
      }
    } catch (err) {
      console.error('Erreur fetch events:', err);
      setError('Impossible de charger les événements');
    } finally {
      setLoading(false); // Termine le chargement
      setRefreshing(false); // Termine le rafraîchissement
    }
  };

  // Charge les événements au montage du composant
  useEffect(() => {
    fetchEvents();
  }, []);

  // Gère le pull-to-refresh
  const onRefresh = () => {
    setRefreshing(true); // Active l'état de rafraîchissement
    fetchEvents(); // Recharge les événements
  };

  // Redirige vers la page de connexion si non connecté
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/auth/login'); // Remplace la navigation par la page de login
    }
  }, [authLoading, isAuthenticated]);

  // Affiche un loader pendant la vérification de l'authentification
  if (authLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF6B00" />
        <Text style={styles.loadingText}>Vérification...</Text>
      </View>
    );
  }

  // Affiche un message si non connecté
  if (!isAuthenticated) {
    return null; // Redirection en cours
  }

  // Affiche un loader pendant le chargement des événements
  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF6B00" />
        <Text style={styles.loadingText}>Chargement des événements...</Text>
      </View>
    );
  }

  // Affiche un message d'erreur
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>❌ {error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchEvents}>
          <Text style={styles.buttonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header avec bouton créer */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Événements à Abidjan</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => router.push('/events/create')}
        >
          <Text style={styles.createButtonText}>+ Créer</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={events}
        renderItem={({ item }) => <EventCard event={item} />}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Aucun événement pour le moment 😢</Text>
            <Text style={styles.emptySubText}>Soyez le premier à créer une sortie !</Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#FF6B00']}
            tintColor="#FF6B00"
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#DDDDDD',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  createButton: {
    backgroundColor: '#FF6B00',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  listContent: {
    padding: 15
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#E91E63',
    marginBottom: 20,
    textAlign: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  retryButton: {
    backgroundColor: '#FF6B00',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 50,
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    color: '#666666',
    marginBottom: 10,
  },
  emptySubText: {
    fontSize: 14,
    color: '#999999',
  },
});