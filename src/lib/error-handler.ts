import { toast } from 'sonner';

export type ErrorCategory = 'network' | 'auth' | 'validation' | 'data' | 'unknown';

interface ClassifiedError {
  category: ErrorCategory;
  userMessage: string;
  technicalMessage: string;
}

export function classifyError(error: unknown): ClassifiedError {
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return {
      category: 'network',
      userMessage: 'Connexion impossible. Vérifiez votre réseau.',
      technicalMessage: error.message,
    };
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();

    if (msg.includes('jwt') || msg.includes('unauthorized') || msg.includes('401') || msg.includes('auth')) {
      return {
        category: 'auth',
        userMessage: 'Session expirée. Veuillez vous reconnecter.',
        technicalMessage: error.message,
      };
    }

    if (msg.includes('validation') || msg.includes('invalid') || msg.includes('required')) {
      return {
        category: 'validation',
        userMessage: 'Données invalides. Vérifiez votre saisie.',
        technicalMessage: error.message,
      };
    }

    if (msg.includes('duplicate') || msg.includes('unique') || msg.includes('constraint') || msg.includes('violates')) {
      return {
        category: 'data',
        userMessage: 'Conflit de données. L\'enregistrement existe peut-être déjà.',
        technicalMessage: error.message,
      };
    }

    if (msg.includes('429') || msg.includes('rate limit')) {
      return {
        category: 'network',
        userMessage: 'Trop de requêtes. Réessayez dans un instant.',
        technicalMessage: error.message,
      };
    }

    if (msg.includes('402') || msg.includes('payment')) {
      return {
        category: 'auth',
        userMessage: 'Crédits insuffisants.',
        technicalMessage: error.message,
      };
    }

    return {
      category: 'unknown',
      userMessage: error.message.length < 100 ? error.message : 'Une erreur est survenue.',
      technicalMessage: error.message,
    };
  }

  return {
    category: 'unknown',
    userMessage: 'Une erreur inattendue est survenue.',
    technicalMessage: String(error),
  };
}

export function handleError(error: unknown, context?: string): ClassifiedError {
  const classified = classifyError(error);
  const prefix = context ? `${context} : ` : '';

  console.error(`[${classified.category}] ${prefix}${classified.technicalMessage}`);

  switch (classified.category) {
    case 'auth':
      toast.error(prefix + classified.userMessage, { duration: 6000 });
      break;
    case 'network':
      toast.error(prefix + classified.userMessage, { duration: 4000 });
      break;
    case 'validation':
      toast.warning(prefix + classified.userMessage);
      break;
    default:
      toast.error(prefix + classified.userMessage);
  }

  return classified;
}
