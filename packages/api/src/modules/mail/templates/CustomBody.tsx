import * as React from 'react';

interface CustomBodyProps {
  html: string;
}

export const CustomBody = ({ html }: CustomBodyProps) => {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
};

export default CustomBody;
