// src/components/Public/AuthCard.jsx
// The card around the login and password pages, with a photo beside it on large screens.

import React from 'react';
import { CARD } from '../../utils/feesStyles';

const AuthCard = ({ title, note, children }) => (
  <div className="flex-1 flex items-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
    <div className={`${CARD} w-full max-w-md lg:max-w-5xl mx-auto overflow-hidden grid lg:grid-cols-2`}>
      <div className="relative hidden lg:block min-h-[32rem]">
        <img src="/images/Computer.jpeg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="p-6 sm:p-10 flex flex-col justify-center">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">{title}</h1>
        {note && <p className="mt-2 text-base text-gray-600 break-words">{note}</p>}
        <div className="mt-7">{children}</div>
      </div>
    </div>
  </div>
);

export default AuthCard;
