import React, { useId, useState } from 'react';
import { Pagination as MuiPagination, PaginationProps, Select, MenuItem, Box, FormControl, InputLabel, SelectChangeEvent, TextField, Typography } from '@mui/material';
import RdsButton from '../rds-button/rds-button';
import KeyboardArrowLeft from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRight from '@mui/icons-material/KeyboardArrowRight';
import { getStyleConfig, calculatePaginationConfig, calculateTotalPages, generateLegendText } from './rds-pagination.helpers';
import { joinClassNames } from '../shared/utils/styling-props';
import './rds-pagination.scss';
export interface RdsPaginationProps extends PaginationProps {
  totalPages?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  showFirstLast?: boolean;
  pageSizeOptions?: number[];
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  showRecordsPerPage?: boolean;
  showDropdown?: boolean;
  showLegend?: boolean;
  legendText?: string;
  showFirst?: boolean;
  showLast?: boolean;
  showManualInput?: boolean;
  paginationStyle?: 'Style 1' | 'Style 2' | 'Style 3' | 'Style 4' | 'Style 5' | 'Style 6' | 'Style 7' | 'Style 8' | 'Style 9' | 'Style 10' | 'Style 11';
}

const RdsPagination = React.forwardRef<HTMLDivElement, RdsPaginationProps>(function RdsPagination({
  totalPages,
  currentPage,
  onPageChange,
  showFirstLast = true,
  count,
  page,
  onChange,
  pageSizeOptions = [10, 50, 100, 500],
  pageSize: pageSizeProp,
  showRecordsPerPage = false,
  showDropdown = false,
  showLegend = false,
  legendText = "{current} of {total} items",
  showFirst = false,
  showLast = false,
  showManualInput = false,
  paginationStyle = 'Style 1',
  onPageSizeChange,
  disabled = false,
  className,
  sx,
  style,
  ...props
}, ref) {
  const [localPageSize, setLocalPageSize] = useState(pageSizeProp || pageSizeOptions[0]);
  const [manualPageInput, setManualPageInput] = useState('');
  const [innerPage, setInnerPage] = useState(1);
  const pageSizeLabelId = `rds-pagination-page-size-label-${useId().replace(/:/g, '')}`;
  const isPageControlled = page !== undefined || currentPage !== undefined;
  const isPageSizeControlled = pageSizeProp !== undefined;
  const pageSize = isPageSizeControlled ? pageSizeProp : localPageSize;

  const styleConfig = getStyleConfig(paginationStyle);
  const { finalSiblingCount, finalBoundaryCount } = calculatePaginationConfig(paginationStyle, styleConfig);
  const { totalPagesCalc, totalRecords } = calculateTotalPages(count, totalPages, pageSize);

  const handleChange = (event: React.SyntheticEvent<unknown>, value: number) => {
    if (!isPageControlled) {
      setInnerPage(value);
    }
    if (onPageChange) {
      onPageChange(value);
    }
    if (onChange) {
      // Always a real React SyntheticEvent (MUI types it as ChangeEvent<unknown>).
      onChange(event as React.ChangeEvent<unknown>, value);
    }
  };

  const handlePageSizeChange = (event: SelectChangeEvent<number>) => {
    const newSize = Number(event.target.value);
    if (!isPageSizeControlled) {
      setLocalPageSize(newSize);
    }
    onPageSizeChange?.(newSize);
  };
  const handleManualPageInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    setManualPageInput(event.target.value);
  };
  const handleManualPageSubmit = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      const pageNumber = Number.parseInt(manualPageInput);
      if (pageNumber >= 1 && pageNumber <= totalPagesCalc) {
        handleChange(event, pageNumber);
        setManualPageInput('');
      }
    }
  };
  const requestedPage = isPageControlled ? (page ?? currentPage ?? 1) : innerPage;
  // Keep the page in range (e.g. after a page-size change shrinks the page count).
  const currentPageNumber = Math.min(Math.max(1, requestedPage), Math.max(1, totalPagesCalc));
  const legendTextGenerated = generateLegendText(legendText, currentPageNumber, pageSize, totalRecords, totalPagesCalc);

  const showFirstBtn = (styleConfig.showFirstControl !== false) && (showFirst || showFirstLast);
  const showLastBtn = (styleConfig.showLastControl !== false) && (showLast || showFirstLast);
  const shouldShowDropdown = showDropdown || showRecordsPerPage || 
    (styleConfig.showDropdownControl && showDropdown !== false && showRecordsPerPage !== false);
  const shouldShowLegend = showLegend || 
    (styleConfig.showLegendControl && showLegend !== false) ||
    (paginationStyle === 'Style 6');
  const shouldShowManualInput = showManualInput || 
    (styleConfig.showManualInputControl && showManualInput !== false);
  return (
    <Box ref={ref} className={`rds-pagination-wrapper ${styleConfig.styleClass || ''}${disabled ? ' rds-pagination-wrapper--disabled' : ''}`} aria-disabled={disabled || undefined}>
      {styleConfig.showPagination && (
      <MuiPagination  className={joinClassNames('rds-pagination', className)}  sx={sx}  style={style}  count={totalPagesCalc}  page={currentPageNumber}  onChange={handleChange}  showFirstButton={showFirstBtn}  showLastButton={showLastBtn}    variant={styleConfig.variant}    shape={styleConfig.shape}    size={styleConfig.size}    siblingCount={finalSiblingCount}    boundaryCount={finalBoundaryCount}  disabled={disabled}  {...props}
      />
      )}
      {styleConfig.showPrevNext && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <RdsButton style="filled" size="small" disabled={disabled || currentPageNumber <= 1} onClick={(event) => handleChange(event, currentPageNumber - 1)}>
            {paginationStyle === 'Style 10' || paginationStyle === 'Style 11' ? (
              <KeyboardArrowLeft />
            ) : (
              'Prev'
            )}
          </RdsButton>
          <RdsButton style="filled" size="small" disabled={disabled || currentPageNumber >= totalPagesCalc} onClick={(event) => handleChange(event, currentPageNumber + 1)}>
            {paginationStyle === 'Style 10' ? (
              <KeyboardArrowRight />
            ) : (
              'Next'
            )}
          </RdsButton>
        </Box>
      )}
      {styleConfig.showNextOnly && (
        <RdsButton style="filled" size="small" text="Next" disabled={disabled || currentPageNumber >= totalPagesCalc} onClick={(event) => handleChange(event, currentPageNumber + 1)} />
      )}
      {shouldShowDropdown && (
      <FormControl size="small" disabled={disabled} className={`pagination-dropdown ${styleConfig.styleClass || ''}`}>
        <InputLabel id={pageSizeLabelId}>Records per page</InputLabel>
        <Select labelId={pageSizeLabelId} value={pageSize} label="Records per page" onChange={handlePageSizeChange}
        >
          {pageSizeOptions.map(opt => (
            <MenuItem key={opt} value={opt}>{opt}</MenuItem>
          ))}
        </Select>
      </FormControl>
      )}
      {shouldShowLegend && (
        <Box className={`pagination-legend ${styleConfig.styleClass || ''}`}>
          {legendTextGenerated}
        </Box>
      )}
      {shouldShowManualInput && (
        <Box className={`pagination-manual-input ${styleConfig.styleClass || ''}`}>
          <Typography variant="body2">
            Go to
          </Typography>
          <TextField  size="small"  disabled={disabled}  value={manualPageInput}  onChange={handleManualPageInput}  onKeyPress={handleManualPageSubmit}  placeholder="1"  inputProps={{    min: 1,    max: totalPagesCalc,    type: 'number'
            }}
          />
          <Typography variant="body2">
            Page
          </Typography>
        </Box>
      )}
    </Box>
  );
});
RdsPagination.displayName = 'RdsPagination';
export default RdsPagination;
