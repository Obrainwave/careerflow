import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  placeholder?: string;
  className?: string;
}

export default function MarkdownRenderer({ content, placeholder = '*Preview will appear here*', className = '' }: MarkdownRendererProps) {
  const markdownStyles = "prose prose-sm max-w-none text-slate-700 !text-[13px] font-semibold leading-snug prose-pre:my-2 prose-pre:p-3 prose-pre:bg-slate-900 prose-pre:text-slate-50 prose-pre:rounded-lg overflow-x-auto [&_:is(h1,h2,h3,h4,h5,h6)]:!mt-0 [&_:is(h1,h2,h3,h4,h5,h6)]:!-mb-4 [&_:is(h1,h2,h3,h4,h5,h6)]:!leading-tight [&_p]:!my-1 [&_ol]:!-my-1 [&_ul]:!-my-1 [&_li]:!-my-1";

  return (
    <div className={`${markdownStyles} ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
        {content || placeholder}
      </ReactMarkdown>
    </div>
  );
}
