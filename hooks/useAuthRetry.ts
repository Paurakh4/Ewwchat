import { useCallback, useState, useRef } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';

/**
 * Custom hook to handle authentication retry flow
 * When a 401 error occurs, it triggers Clerk's sign-in modal
 * and automatically retries the failed operation after successful sign-in
 */
export const useAuthRetry = () => {
  const { isLoaded: userLoaded, user, isSignedIn } = useUser();
  const clerk = useClerk();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const retryCallbackRef = useRef<(() => Promise<void>) | null>(null);

  const handleAuthSuccess = useCallback(async () => {
    setIsAuthModalOpen(false);
    // Small delay to ensure auth state has updated
    await new Promise(resolve => setTimeout(resolve, 100));
    
    if (retryCallbackRef.current) {
      try {
        await retryCallbackRef.current();
      } catch (error) {
        console.error('Failed to retry after auth:', error);
      }
      retryCallbackRef.current = null;
    }
  }, []);

  const handleAuthError = useCallback(
    async (error: any, retryFn?: () => Promise<void>): Promise<boolean> => {
      // Check if it's a 401 Unauthorized error
      const is401 = 
        error?.status === 401 || 
        error?.message?.includes('401') ||
        error?.message?.includes('Unauthorized') ||
        error?.statusCode === 401;

      if (is401 && retryFn) {
        console.log('Auth required (401), showing sign-in modal');
        
        // Store the retry function
        retryCallbackRef.current = retryFn;
        setIsAuthModalOpen(true);
        
        // Open Clerk sign-in
        try {
          await clerk?.redirectToSignIn({
            redirectUrl: window.location.href,
          });
        } catch (signInError) {
          console.error('Failed to open sign-in:', signInError);
          setIsAuthModalOpen(false);
          retryCallbackRef.current = null;
        }
        
        return true;
      }
      return false;
    },
    [clerk]
  );

  return {
    handleAuthError,
    handleAuthSuccess,
    isAuthModalOpen,
    isUserLoaded: userLoaded,
    isSignedIn: !!isSignedIn,
    user,
  };
};
