import React from 'react';
import { DictionaryEntry } from '../types';
import { SignAvatar3D } from './SignAvatar3D';

interface SignVideoPlayerProps {
  entry: DictionaryEntry | null;
  heightClass?: string;
  subtitleOriginal?: string;
  subtitleRomanized?: string | null;
}

export const SignVideoPlayer: React.FC<SignVideoPlayerProps> = ({
  entry,
  heightClass = 'h-[320px]',
  subtitleOriginal,
  subtitleRomanized,
}) => {
  return (
    <SignAvatar3D
      text={entry?.phrase || 'Hello'}
      subtitleOriginal={subtitleOriginal}
      subtitleRomanized={subtitleRomanized}
      heightClass={heightClass}
      autoPlay={true}
    />
  );
};
