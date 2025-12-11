// app/events/create.js - Écran de création d'événement
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from '../components/AuthProvider';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function CreateEventScreen() {
  const { token } = useAuth();
  const router = useRouter();
  
  // États pour les champs du formulaire
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('friends');
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [maxParticipants, setMaxParticipants] = useState('10');
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationError, setLocationError] = useState('');

  // Gestion des permissions et récupération de la position
  const handleLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission requise',
          'Pour créer un événement, nous avons besoin de votre position.',
          [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Paramètres', onPress: () => Linking.openSettings() },
          ]
        );
        return null;
      }
      
      setLoading(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeout: 15000,
      });

      // Récupération de l'adresse
      const address = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      const locationData = {
        coordinates: [location.coords.longitude, location.coords.latitude],
        address: address[0]?.formattedAddress || 'Adresse non disponible',
      };

      setCurrentLocation(locationData);
      setLocationName('Ma position actuelle');
      setLocationAddress(locationData.address);
      setLocationError('');
      
      return locationData;
      
      setLocationError('');
    } catch (error) {
      console.error('Erreur de localisation :', error);
      setLocationError('Impossible de récupérer la position actuelle');
    } finally {
      setLoading(false);
    }
  };

  // Validation du formulaire
  const validateForm = () => {
    const errors = [];
    
    if (!title.trim()) errors.push('Le titre est requis');
    if (!description.trim()) errors.push('La description est requise');
    if (!type) errors.push('Veuillez sélectionner un type d\'événement');
    if (!currentLocation) errors.push('Veuillez ajouter un lieu à votre événement');
    if (!date) errors.push('La date est requise');
    if (!time) errors.push('L\'heure est requise');
    if (maxParticipants && isNaN(parseInt(maxParticipants, 10))) {
      errors.push('Le nombre maximum de participants doit être un nombre');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
    };
  };

  // Création de l'événement
  const createEvent = async () => {
    try {
      // Validation des champs obligatoires
      if (!title.trim()) {
        Alert.alert('Erreur', 'Veuillez entrer un titre pour votre événement');
        return;
      }
      
      if (!description.trim()) {
        Alert.alert('Erreur', 'Veuillez entrer une description');
        return;
      }
      
      if (!locationName.trim()) {
        Alert.alert('Erreur', 'Veuillez entrer le nom du lieu');
        return;
      }

      if (!date || !time) {
        Alert.alert('Erreur', 'Veuillez entrer la date et l\'heure');
        return;
      }

      setLoading(true);
      
      // Combine la date et l'heure
      const eventDate = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        time.getHours(),
        time.getMinutes()
      );
      
      // Envoi des données à l'API
      const response = await fetch('http://VOTRE_IP:5000/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          type,
          location: {
            name: locationName.trim(),
            address: locationAddress.trim(),
            coordinates: currentLocation?.coordinates || null,
            type: 'Point'
          },
          date: eventDate.toISOString(),
          maxParticipants: maxParticipants ? parseInt(maxParticipants, 10) : 10,
          tags: tags.split(',').map(tag => tag.trim()).filter(Boolean)
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Erreur lors de la création de l\'événement');
      }

      if (data.success) {
        // Réinitialisation du formulaire
        setTitle('');
        setDescription('');
        setType('friends');
        setCurrentLocation(null);
        setLocationName('');
        setLocationAddress('');
        setDate(new Date());
        setTime(new Date());
        setMaxParticipants('10');
        setTags('');
        
        Alert.alert('Succès', 'Événement créé avec succès !');
        router.back(); // Retour à l'écran précédent
      } else {
        throw new Error(data.error || 'Échec de la création');
      }

    } catch (error) {
      console.error('Erreur création événement:', error);
      Alert.alert('Erreur', error.message || 'Impossible de créer l\'événement');
    } finally {
      setLoading(false);
    }
  };

  // Afficher le sélecteur de date
  const showDatepicker = () => {
    setShowDatePicker(true);
  };

  // Afficher le sélecteur d'heure
  const showTimepicker = () => {
    setShowTimePicker(true);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Créer un événement</Text>
      
      {/* Type d'événement */}
      <Text style={styles.label}>Type d'événement</Text>
      <View style={styles.typeSelector}>
        <TouchableOpacity
          style={[styles.typeButton, type === 'friends' && styles.typeButtonActive]}
          onPress={() => setType('friends')}
        >
          <Text style={[styles.typeButtonText, type === 'friends' && styles.typeButtonTextActive]}>
            👥 Sortie entre amis
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.typeButton, type === 'date' && styles.typeButtonActive]}
          onPress={() => setType('date')}
        >
          <Text style={[styles.typeButtonText, type === 'date' && styles.typeButtonTextActive]}>
            💕 Date
          </Text>
        </TouchableOpacity>
      </View>

      {/* Titre */}
      <Text style={styles.label}>Titre de l'événement *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: Maquis chez Maman, zouglou à Adjame"
        value={title}
        onChangeText={setTitle}
      />

      {/* Description */}
      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textarea]}
        placeholder="Décrivez l'événement, l'ambiance, ce qui est prévu..."
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
      />

      {/* Lieu */}
      <Text style={styles.label}>Nom du lieu *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: Plage de Bassam, Maquis du port"
        value={locationName}
        onChangeText={setLocationName}
      />

      <Text style={styles.label}>Adresse</Text>
      <TextInput
        style={styles.input}
        placeholder="Adresse complète (optionnel)"
        value={locationAddress}
        onChangeText={setLocationAddress}
      />

      <TouchableOpacity 
        style={styles.locationButton} 
        onPress={handleLocationPermission}
        disabled={loading}
      >
        <Text style={styles.locationButtonText}>📍 Utiliser ma position actuelle</Text>
      </TouchableOpacity>
      {locationError ? <Text style={styles.errorText}>{locationError}</Text> : null}

      {/* Date et heure */}
      <View style={styles.dateTimeRow}>
        <View style={styles.dateTimeInput}>
          <Text style={styles.label}>Date *</Text>
          <TouchableOpacity style={styles.input} onPress={showDatepicker}>
            <Text>{date.toLocaleDateString('fr-FR')}</Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) setDate(selectedDate);
              }}
            />
          )}
        </View>
        <View style={styles.dateTimeInput}>
          <Text style={styles.label}>Heure *</Text>
          <TouchableOpacity style={styles.input} onPress={showTimepicker}>
            <Text>{time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
          </TouchableOpacity>
          {showTimePicker && (
            <DateTimePicker
              value={time}
              mode="time"
              display="default"
              onChange={(event, selectedTime) => {
                setShowTimePicker(false);
                if (selectedTime) setTime(selectedTime);
              }}
            />
          )}
        </View>
      </View>

      {/* Participants */}
      <Text style={styles.label}>Nombre maximum de participants</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: 10"
        value={maxParticipants}
        onChangeText={setMaxParticipants}
        keyboardType="number-pad"
      />

      {/* Tags */}
      <Text style={styles.label}>Tags (séparés par des virgules)</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: zouglou, poulet-bicyclette, maquis, plage"
        value={tags}
        onChangeText={setTags}
      />

      {/* Bouton créer */}
      <TouchableOpacity
        style={[styles.createButton, loading && styles.buttonDisabled]}
        onPress={createEvent}
        disabled={loading}
      >
        <Text style={styles.createButtonText}>
          {loading ? 'Création en cours...' : 'Créer l\'événement'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#555',
    marginBottom: 5,
    marginTop: 15,
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    marginRight: 10,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#FF6B00',
    borderColor: '#FF6B00',
  },
  typeButtonText: {
    fontSize: 14,
    color: '#666',
  },
  typeButtonTextActive: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  textarea: {
    height: 100,
    textAlignVertical: 'top',
  },
  locationButton: {
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  locationButtonText: {
    color: '#555',
    fontSize: 14,
    marginLeft: 8,
  },
  dateTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  dateTimeInput: {
    width: '48%',
  },
  createButton: {
    backgroundColor: '#FF6B00',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  createButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  errorText: {
    color: '#E91E63',
    fontSize: 12,
    marginTop: -10,
    marginBottom: 10,
  },
});