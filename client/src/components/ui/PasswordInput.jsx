import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import Input from './Input.jsx';

// A password field with an eye button: tap it to see what was typed (and catch a mistake), tap
// again to hide it. It starts hidden. Everything else (label, hint, error) works like Input.
export default function PasswordInput(props) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <Input
      {...props}
      type={isVisible ? 'text' : 'password'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          aria-label="Show password"
          aria-pressed={isVisible}
          aria-controls={props.id}
          onClick={() => setIsVisible((visible) => !visible)}
          className="absolute inset-y-0 right-0 flex w-13 items-center justify-center rounded-r-xl text-text-muted hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          {isVisible ? (
            <EyeOff size={22} aria-hidden="true" />
          ) : (
            <Eye size={22} aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}
