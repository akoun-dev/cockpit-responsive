import { useState } from 'react';
import { ThumbsUp, ThumbsDown, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { toast } from 'sonner';

interface AiFeedbackButtonsProps {
  module: string;
  responseText: string;
  className?: string;
}

export function AiFeedbackButtons({ module, responseText, className }: AiFeedbackButtonsProps) {
  const [rating, setRating] = useState<'up' | 'down' | null>(null);
  const [showComment, setShowComment] = useState(false);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const user = useAppStore((s) => s.user);

  const submit = async (r: 'up' | 'down', commentText?: string) => {
    if (!user?.id) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from('ai_feedback').insert({
        user_id: user.id,
        module,
        response_text: responseText.slice(0, 2000),
        rating: r,
        comment: commentText || null,
      });
      if (error) throw error;
      toast.success(r === 'up' ? 'Merci pour votre retour positif !' : 'Merci, votre signalement est enregistré.');
    } catch {
      toast.error('Erreur lors de l\'envoi du feedback');
    }
    setSubmitting(false);
  };

  const handleRating = async (r: 'up' | 'down') => {
    setRating(r);
    if (r === 'up') {
      await submit('up');
    } else {
      setShowComment(true);
    }
  };

  const handleSendComment = async () => {
    await submit('down', comment);
    setShowComment(false);
  };

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <span className="text-xs text-muted-foreground mr-1">Cette analyse est-elle utile ?</span>
      <Button
        variant="ghost"
        size="sm"
        disabled={!!rating || submitting}
        onClick={() => handleRating('up')}
        className={cn(
          'h-7 w-7 p-0 rounded-full',
          rating === 'up' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30'
        )}
      >
        <ThumbsUp className="h-3.5 w-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={!!rating || submitting}
        onClick={() => handleRating('down')}
        className={cn(
          'h-7 w-7 p-0 rounded-full',
          rating === 'down' && 'bg-destructive/10 text-destructive'
        )}
      >
        <ThumbsDown className="h-3.5 w-3.5" />
      </Button>

      {showComment && (
        <div className="flex items-center gap-1.5 ml-1 animate-in slide-in-from-left-2">
          <input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Quel problème avez-vous noté ?"
            className="h-7 text-xs border rounded-lg px-2 bg-background w-48 focus:outline-none focus:ring-1 focus:ring-[hsl(var(--suta-purple))]"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSendComment}
            disabled={submitting}
            className="h-7 w-7 p-0 rounded-full text-[hsl(var(--suta-purple))]"
          >
            <Send className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setShowComment(false); setRating(null); }}
            className="h-7 w-7 p-0 rounded-full"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}
    </div>
  );
}
