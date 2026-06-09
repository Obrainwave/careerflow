import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Metadata } from 'next';
import ContactForm from './ContactForm';

export const metadata: Metadata = {
  title: 'Contact Us | CareerFlow',
  description: 'Get in touch with the CareerFlow team.',
};

export default function ContactPage() {
  return (
    <div className="bg-[var(--background)] min-h-screen animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="max-w-6xl mx-auto px-6">
        
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h1 className="text-2xl md:text-4xl font-bold text-[var(--primary)] mb-4">Get in Touch</h1>
          <p className="text-xl text-soft font-medium">
            Have a question, feedback, or need support? We're here to help. Fill out the form below and our team will get back to you shortly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Contact Info */}
          <div className="lg:col-span-1 space-y-8">
            <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
              <div className="w-12 h-12 bg-blue-50 text-[var(--primary)] rounded-xl flex items-center justify-center shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-800 mb-1">Email Us</h3>
                <p className="text-soft font-medium">info@zuqolab.com</p>
                <p className="text-soft font-medium">contact@zuqolab.com</p>
              </div>
            </div>

          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2">
            <ContactForm />
          </div>

        </div>
      </div>
    </div>
  );
}
