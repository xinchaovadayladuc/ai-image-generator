/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { ImageIcon, Loader2, Download, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Initialize the Gemini API client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setError(null);
    setImageUrl(null);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { text: prompt },
          ],
        },
      });

      let foundImage = false;
      if (response.candidates && response.candidates[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64EncodeString = part.inlineData.data;
            const mimeType = part.inlineData.mimeType || 'image/png';
            setImageUrl(`data:${mimeType};base64,${base64EncodeString}`);
            foundImage = true;
            break;
          }
        }
      }

      if (!foundImage) {
        throw new Error("No image was returned by the model.");
      }
    } catch (err: any) {
      console.error("Generation error:", err);
      setError(err.message || "Failed to generate image. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!imageUrl) return;
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `generated-image-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-3xl space-y-8">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-neutral-900 rounded-2xl mb-4 shadow-lg">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-neutral-900">
            AI Image Generator
          </h1>
          <p className="text-lg text-neutral-500 max-w-xl mx-auto">
            Mô tả hình ảnh bạn muốn, và AI sẽ tạo ra nó trong vài giây.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-neutral-200 overflow-hidden">
          <div className="p-6 sm:p-8">
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label htmlFor="prompt" className="sr-only">Image Prompt</label>
                <textarea
                  id="prompt"
                  rows={3}
                  className="block w-full rounded-2xl border-0 py-4 px-5 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-200 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-neutral-900 sm:text-lg sm:leading-6 resize-none transition-shadow"
                  placeholder="Một thành phố tương lai với xe bay vào lúc hoàng hôn..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={isGenerating}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!prompt.trim() || isGenerating}
                  className="inline-flex items-center justify-center rounded-xl bg-neutral-900 px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                      Đang tạo...
                    </>
                  ) : (
                    <>
                      <ImageIcon className="-ml-1 mr-2 h-5 w-5" />
                      Tạo Hình Ảnh
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Result Area */}
          <div className="bg-neutral-100 border-t border-neutral-200 p-6 sm:p-8 min-h-[400px] flex flex-col items-center justify-center relative">
            <AnimatePresence mode="wait">
              {isGenerating && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center text-neutral-500 bg-neutral-100/80 backdrop-blur-sm z-10"
                >
                  <Loader2 className="w-12 h-12 animate-spin mb-4 text-neutral-900" />
                  <p className="text-lg font-medium animate-pulse">Đang vẽ bức tranh của bạn...</p>
                </motion.div>
              )}

              {error && !isGenerating && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center text-red-500 text-center max-w-md"
                >
                  <AlertCircle className="w-12 h-12 mb-4" />
                  <p className="text-lg font-medium">{error}</p>
                </motion.div>
              )}

              {!imageUrl && !isGenerating && !error && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center text-neutral-400 text-center"
                >
                  <ImageIcon className="w-16 h-16 mb-4 opacity-50" />
                  <p className="text-lg">Hình ảnh của bạn sẽ xuất hiện ở đây</p>
                </motion.div>
              )}

              {imageUrl && !isGenerating && (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full flex flex-col items-center space-y-6"
                >
                  <div className="relative group rounded-2xl overflow-hidden shadow-lg w-full max-w-2xl bg-white">
                    <img
                      src={imageUrl}
                      alt={prompt}
                      className="w-full h-auto object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button
                        onClick={handleDownload}
                        className="inline-flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md px-6 py-3 text-base font-semibold text-white hover:bg-white/30 transition-colors"
                      >
                        <Download className="mr-2 h-5 w-5" />
                        Tải Xuống
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
