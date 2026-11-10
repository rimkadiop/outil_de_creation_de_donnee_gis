# Design Document

## Overview

The vocal recorder typing system is a sophisticated voice input solution designed specifically for French cadastral mapping applications. It provides automatic voice recognition with intelligent text processing, French language support, and robust error handling. The system integrates seamlessly with the existing modal-based pin placement workflow.

## Architecture

### Core Components

```mermaid
graph TB
    A[Modal Trigger] --> B[Auto Voice Activation]
    B --> C[Dual Recognition System]
    C --> D[Automatic Recognition]
    C --> E[Manual Recognition]
    D --> F[French Language Processor]
    E --> F
    F --> G[Text Cleaning Engine]
    G --> H[UI Feedback System]
    H --> I[Input Field Integration]
    
    subgraph "Recognition Engines"
        D
        E
    end
    
    subgraph "Processing Pipeline"
        F
        G
    end
    
    subgraph "User Interface"
        H
        I
    end
```

### System Flow

1. **Modal Activation**: When "Add Pin" modal opens, automatic voice recognition starts
2. **Dual Recognition**: Both automatic (continuous) and manual (button-triggered) recognition available
3. **Language Processing**: French-specific number, letter, and building type conversion
4. **Text Cleaning**: Automatic removal of unwanted punctuation and formatting
5. **UI Integration**: Seamless integration with input field and visual feedback

## Components and Interfaces

### VoiceInputManager Class

```javascript
class VoiceInputManager {
    constructor() {
        this.recognition = null;           // Manual recognition instance
        this.autoRecognition = null;       // Automatic recognition instance
        this.isListening = false;
        this.processingQueue = [];
    }
    
    // Core Methods
    startAutoVoiceRecognition()
    startVoiceInput()
    stopVoiceInput()
    processRecognitionResult(transcript)
    sophisticatedFrenchCleaning(text)
    
    // UI Methods
    showVoiceStatus(message, type)
    hideVoiceStatus()
    resetVoiceButton()
    updateVoiceButton(state)
}
```

### FrenchLanguageProcessor

```javascript
class FrenchLanguageProcessor {
    constructor() {
        this.numberReplacements = new Map();
        this.letterReplacements = new Map();
        this.buildingTypes = new Map();
    }
    
    // Processing Methods
    convertFrenchNumbers(text)
    convertFrenchLetters(text)
    standardizeBuildingTypes(text)
    removeUnwantedPunctuation(text)
    
    // Validation Methods
    validateProcessedText(original, processed)
    getConfidenceScore(text)
}
```

### ErrorHandler

```javascript
class ErrorHandler {
    constructor() {
        this.errorTypes = new Map();
        this.recoveryStrategies = new Map();
    }
    
    // Error Handling
    handleRecognitionError(error)
    provideFrenchErrorMessage(errorType)
    suggestRecoveryAction(error)
    logErrorForAnalytics(error, context)
}
```

## Data Models

### Recognition Result

```javascript
interface RecognitionResult {
    transcript: string;
    confidence: number;
    alternatives?: string[];
    timestamp: number;
    source: 'auto' | 'manual';
    processingSteps: ProcessingStep[];
}
```

### Processing Step

```javascript
interface ProcessingStep {
    type: 'number_conversion' | 'letter_conversion' | 'building_standardization' | 'punctuation_removal';
    input: string;
    output: string;
    confidence: number;
    applied: boolean;
}
```

### Voice Status

```javascript
interface VoiceStatus {
    state: 'idle' | 'listening' | 'processing' | 'success' | 'error';
    message: string;
    messageType: 'info' | 'success' | 'warning' | 'error';
    timestamp: number;
    autoHide: boolean;
    hideDelay?: number;
}
```

## Error Handling

### Error Categories

1. **Browser Compatibility Errors**
   - No Web Speech API support
   - Graceful degradation to manual input
   - Clear messaging about limitations

2. **Permission Errors**
   - Microphone access denied
   - Step-by-step permission instructions
   - Alternative input methods

3. **Network Errors**
   - Connectivity issues during recognition
   - Retry mechanisms with exponential backoff
   - Offline capability where possible

4. **Recognition Errors**
   - No speech detected
   - Low confidence results
   - Automatic retry with different parameters

### Error Recovery Strategies

```javascript
const errorRecoveryStrategies = {
    'no-speech': {
        message: 'Aucune parole détectée. Veuillez réessayer.',
        action: 'auto_restart',
        maxRetries: 3
    },
    'not-allowed': {
        message: 'Permission du microphone refusée. Veuillez autoriser l\'accès.',
        action: 'show_permission_guide',
        fallback: 'manual_input'
    },
    'network': {
        message: 'Erreur réseau. Vérifiez votre connexion.',
        action: 'retry_with_delay',
        delay: 2000
    }
};
```

## Testing Strategy

### Unit Testing

1. **French Language Processing Tests**
   - Number conversion accuracy (un → 1, vingt et un → 21)
   - Letter pronunciation conversion (ah → A, bay → B)
   - Building type standardization (maison → Maison)
   - Punctuation removal (dots, spaces, special characters)

2. **Recognition Engine Tests**
   - Mock Web Speech API responses
   - Error condition simulation
   - Confidence threshold validation
   - Alternative result processing

3. **UI Integration Tests**
   - Modal activation triggers
   - Button state management
   - Status message display
   - Input field integration

### Integration Testing

1. **Cross-Browser Compatibility**
   - Chrome/Chromium (full support)
   - Edge (full support)
   - Safari (limited support)
   - Firefox (graceful degradation)

2. **Performance Testing**
   - Recognition startup time (<300ms)
   - Processing latency (<500ms)
   - Memory usage monitoring
   - Battery impact on mobile

3. **Accessibility Testing**
   - Screen reader compatibility
   - Keyboard navigation
   - ARIA label validation
   - Focus management

### End-to-End Testing

1. **Real-World Scenarios**
   - Various French accents and pronunciations
   - Background noise handling
   - Complex address patterns
   - Error recovery workflows

2. **User Experience Testing**
   - Task completion rates
   - Error frequency analysis
   - User satisfaction metrics
   - Learning curve assessment

## Performance Considerations

### Optimization Strategies

1. **Recognition Engine Optimization**
   - Lazy loading of speech recognition instances
   - Resource cleanup after use
   - Efficient event listener management
   - Memory leak prevention

2. **Processing Pipeline Optimization**
   - Cached regex patterns for text processing
   - Optimized French language dictionaries
   - Batch processing for multiple alternatives
   - Minimal DOM manipulation

3. **Network Optimization**
   - Local processing where possible
   - Efficient error retry mechanisms
   - Bandwidth-conscious recognition settings
   - Offline capability planning

### Performance Metrics

- **Recognition Accuracy**: >95% for French house names
- **Processing Speed**: <500ms from speech to cleaned text
- **Startup Time**: <300ms for automatic activation
- **Memory Usage**: <10MB additional overhead
- **Battery Impact**: Minimal on mobile devices

## Security and Privacy

### Privacy Protection

1. **No Audio Storage**
   - Real-time processing only
   - No server transmission of audio data
   - Temporary recognition results only
   - User control over activation

2. **Permission Management**
   - Explicit user consent required
   - Clear permission prompts
   - Graceful permission denial handling
   - No persistent recording

3. **Data Minimization**
   - Process only necessary text
   - No user profiling or tracking
   - Local processing preferred
   - Minimal data retention

## Accessibility Features

### WCAG 2.1 Compliance

1. **Keyboard Navigation**
   - Tab order includes voice button
   - Enter/Space key activation
   - Escape key cancellation
   - Focus management

2. **Screen Reader Support**
   - ARIA labels for all controls
   - Status announcements
   - Error descriptions
   - Result confirmation

3. **Visual Accessibility**
   - High contrast mode support
   - Reduced motion preferences
   - Clear visual indicators
   - Scalable interface elements

## Future Enhancements

### Planned Improvements

1. **Multi-Language Support**
   - Additional language packs
   - Automatic language detection
   - Mixed-language processing
   - Regional dialect support

2. **Advanced Features**
   - Continuous listening mode
   - Voice commands for navigation
   - Custom vocabulary training
   - Offline speech recognition

3. **Integration Enhancements**
   - Voice shortcuts for common actions
   - Batch voice input processing
   - Voice-guided workflows
   - Integration with other mapping tools