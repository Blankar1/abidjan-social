// app/auth/login.js - Écran de connexion avec numéro et code SMS
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../components/AuthProvider';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const [phoneNumber, setPhoneNumber] = useState(''); // État pour le numéro de téléphone
  const [verificationCode, setVerificationCode] = useState(''); // État pour le code de vérification
  const [step, setStep] = useState('phone'); // État pour l'étape actuelle ('phone' ou 'code')
  const [loading, setLoading] = useState(false); // État de chargement
  const { login } = useAuth(); // Récupère la fonction login du contexte
  const router = useRouter(); // Récupère le router pour la navigation

  // Fonction pour formater le numéro de téléphone ivoirien
  const formatPhoneNumber = (text) => {
    // Supprime tous les caractères non numériques
    const cleaned = text.replace(/\D/g, '');
    // Formate en +225 XX XX XX XX XX
    if (cleaned.startsWith('225')) {
      return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 5)} ${cleaned.slice(5, 7)} ${cleaned.slice(7, 9)} ${cleaned.slice(9, 11)}`;
    }
    return `+225 ${cleaned.slice(0, 2)} ${cleaned.slice(2, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)} ${cleaned.slice(8, 10)}`;
  };

  // Envoie le code de vérification par SMS
  const sendVerificationCode = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      Alert.alert('Erreur', 'Veuillez entrer un numéro de téléphone valide');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch('http://VOTRE_IP:5000/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setStep('code'); // Passe à l'étape de saisie du code
        Alert.alert('Code envoyé', 'Un code de vérification vous a été envoyé par SMS');
      } else {
        Alert.alert('Erreur', data.error || 'Échec de l\'envoi du code');
      }
    } catch (error) {
      console.error('Erreur envoi code:', error);
      Alert.alert('Erreur', 'Impossible de contacter le serveur');
    } finally {
      setLoading(false);
    }
  };

  // Vérifie le code et connecte l'utilisateur
  const verifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      Alert.alert('Erreur', 'Veuillez entrer le code de 6 chiffres');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch('http://VOTRE_IP:5000/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber, code: verificationCode })
      });
      
      const data = await response.json();
      
      if (data.success) {
        await login(data.user, data.token); // Connecte l'utilisateur
        router.replace('/'); // Redirige vers l'accueil
      } else {
        Alert.alert('Erreur', data.error || 'Code invalide');
      }
    } catch (error) {
      console.error('Erreur vérification code:', error);
      Alert.alert('Erreur', 'Impossible de vérifier le code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Abidjan Social</Text>
      
      {step === 'phone' ? (
        // Étape 1 : Saisie du numéro de téléphone
        <>
          <Text style={styles.subtitle}>Entrez votre numéro de téléphone</Text>
          <TextInput
            style={styles.input}
            placeholder="+225 07 77 60 06 83"
            value={formatPhoneNumber(phoneNumber)}
            onChangeText={(text) => setPhoneNumber(text.replace(/\D/g, '').slice(0, 10))}
            keyboardType="phone-pad"
            autoFocus={true}
          />
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={sendVerificationCode}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Envoi en cours...' : 'Envoyer le code'}
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        // Étape 2 : Saisie du code de vérification
        <>
          <Text style={styles.subtitle}>Code de vérification envoyé à {formatPhoneNumber(phoneNumber)}</Text>
          <TextInput
            style={styles.input}
            placeholder="123456"
            value={verificationCode}
            onChangeText={setVerificationCode}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus={true}
          />
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={verifyCode}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Vérification...' : 'Vérifier'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStep('phone')}>
            <Text style={styles.link}>Modifier le numéro</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Prend tout l'espace disponible
    justifyContent: 'center', // Centre verticalement
    alignItems: 'center', // Centre horizontalement
    padding: 20, // Espacement intérieur
    backgroundColor: '#F5F5F5' // Couleur de fond gris clair
  },
  title: {
    fontSize: 32, // Taille de police grande
    fontWeight: 'bold', // Gras
    color: '#FF6B00', // Couleur orange
    marginBottom: 20 // Espacement en bas
  },
  subtitle: {
    fontSize: 16, // Taille de police moyenne
    color: '#666666', // Couleur gris foncé
    marginBottom: 20, // Espacement en bas
    textAlign: 'center' // Texte centré
  },
  input: {
    width: '100%', // Prend toute la largeur
    height: 50, // Hauteur fixe
    borderWidth: 1, // Bordure de 1 pixel
    borderColor: '#DDDDDD', // Couleur de bordure gris clair
    borderRadius: 8, // Coins arrondis
    paddingHorizontal: 15, // Espacement horizontal intérieur
    marginBottom: 20, // Espacement en bas
    backgroundColor: '#FFFFFF', // Fond blanc
    fontSize: 16 // Taille de police
  },
  button: {
    width: '100%', // Prend toute la largeur
    height: 50, // Hauteur fixe
    backgroundColor: '#FF6B00', // Fond orange
    justifyContent: 'center', // Centre le texte verticalement
    alignItems: 'center', // Centre le texte horizontalement
    borderRadius: 8, // Coins arrondis
    marginBottom: 15 // Espacement en bas
  },
  buttonDisabled: {
    backgroundColor: '#CCCCCC' // Gris quand désactivé
  },
  buttonText: {
    color: '#FFFFFF', // Texte blanc
    fontSize: 16, // Taille de police
    fontWeight: 'bold' // Gras
  },
  link: {
    color: '#FF6B00', // Couleur orange
    fontSize: 14, // Taille de police
    marginTop: 10 // Espacement en haut
  }
});