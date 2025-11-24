#!/bin/bash

# Script para testar a integração n8n com Klauzen
# Este script testa o webhook manualmente enviando dados de exemplo

echo "🧪 Teste de Integração n8n - Klauzen"
echo "===================================="
echo ""

# Verificar se a URL do webhook foi fornecida
WEBHOOK_URL="${1:-http://localhost:5678/webhook/klauzen/workout-generated}"

echo "📡 Enviando dados para: $WEBHOOK_URL"
echo ""

# Dados de exemplo
PAYLOAD='{
  "event": "workout_generated",
  "timestamp": "2024-11-15T10:30:00.000Z",
  "user": {
    "id": "test_user_123",
    "email": "teste@klauzen.com",
    "age": 30,
    "weight": 75,
    "height": 175,
    "goal": "Perda de peso",
    "fitnessLevel": "Intermediário"
  },
  "workout": {
    "id": "test_workout_456",
    "name": "Treino HIIT Teste",
    "description": "Treino de alta intensidade para teste de integração",
    "exerciseCount": 8,
    "totalDuration": 45
  },
  "request": {
    "userRequest": "Quero um treino HIIT de 30 minutos para queimar gordura",
    "conversationHistory": [
      "Quero um treino HIIT de 30 minutos para queimar gordura"
    ]
  }
}'

# Enviar requisição
echo "📤 Enviando payload:"
echo "$PAYLOAD" | jq '.'
echo ""

RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD")

# Separar corpo da resposta e código HTTP
HTTP_BODY=$(echo "$RESPONSE" | sed '$d')
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

echo "📥 Resposta do servidor:"
echo "Status: $HTTP_CODE"

if [ -n "$HTTP_BODY" ]; then
  echo "Body:"
  echo "$HTTP_BODY" | jq '.' 2>/dev/null || echo "$HTTP_BODY"
fi

echo ""

# Verificar resultado
if [ "$HTTP_CODE" -eq 200 ]; then
  echo "✅ Teste passou! Webhook funcionando corretamente."
  exit 0
elif [ "$HTTP_CODE" -eq 404 ]; then
  echo "❌ Erro 404: Webhook não encontrado."
  echo "   Verifique se:"
  echo "   1. O n8n está rodando"
  echo "   2. O workflow está ativado"
  echo "   3. A URL do webhook está correta"
  exit 1
elif [ "$HTTP_CODE" -eq 401 ] || [ "$HTTP_CODE" -eq 403 ]; then
  echo "❌ Erro de autenticação: $HTTP_CODE"
  echo "   Verifique se o token de autenticação está correto"
  exit 1
else
  echo "⚠️  Erro inesperado: $HTTP_CODE"
  echo "   Verifique os logs do n8n para mais detalhes"
  exit 1
fi
