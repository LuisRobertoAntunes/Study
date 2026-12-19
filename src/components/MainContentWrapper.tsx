'use client';

import React from 'react';
import { useSidebar } from '../context/SidebarContext';
import { BsList } from 'react-icons/bs';

const MainContentWrapper = ({ children }: { children: React.ReactNode }) => {
  const { isSidebarExpanded, toggleSidebar } = useSidebar();

  return (
    <>
      {isSidebarExpanded && (
        <button
          type="button"
          className="fixed inset-0 top-8 z-40 cursor-default bg-black/35 md:hidden"
          aria-label="Fechar menu de navegação"
          onClick={toggleSidebar}
        />
      )}
      <main
        className={`transition-all duration-300 ease-in-out ${isSidebarExpanded ? 'ml-0 md:ml-72' : 'ml-0'} relative bg-gray-100 dark:bg-gray-900 h-[calc(100vh-2rem)] overflow-y-auto`}
      >
      {!isSidebarExpanded && (
        <button onClick={toggleSidebar} aria-label="Abrir menu de navegação" className="fixed top-10 left-0 py-2 px-6 bg-gold-500 text-white rounded-tr-full rounded-br-full shadow-md focus:outline-none focus:ring-2 focus:ring-gold-600 z-30 transition-all duration-300 ease-in-out dark:bg-gray-800 dark:focus:ring-gold-500">
          <BsList size={24} />
        </button>
      )}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </div>
      </main>
    </>
  );
};

export default MainContentWrapper;
