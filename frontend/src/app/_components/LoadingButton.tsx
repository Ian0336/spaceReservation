import React, { useTransition } from 'react'
import { createPortal } from 'react-dom';
import LoadingOverlay from './Loading';

function LoadingButton({ children, className, onClick, onClickFirst = () => {} }: { children: React.ReactNode, className: string, onClick: () => void, onClickFirst?: () => void }) {
  const [isPending, startTransition] = useTransition();
  
  const handleClick = () => {
    onClickFirst();
    startTransition(() => {   
      try { navigator.vibrate?.(10); } catch {}
      onClick();
    });
  };
  
  return (
    <>
      <button
        className={className}
        disabled={isPending}
        aria-busy={isPending}
        onClick={handleClick}
      >
        {children}
      </button>
      
      {isPending && typeof document !== 'undefined' && createPortal(
        <LoadingOverlay />,
        document.body
      )}
    </>
  );
}

export default LoadingButton;