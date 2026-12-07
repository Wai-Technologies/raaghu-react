import React from 'react';
import { getCSSVar, useChartThemeMode } from '../chart-utils';
import { WorldMap } from 'react-svg-worldmap';
import './rds-comp-map.scss';
import Box from '@mui/material/Box';
import { joinClassNames, type RdsStylingProps } from '../../raaghu-elements/shared/utils/styling-props';
import { componentTokens, mapTokens } from '../../raaghu-react-themes/tokens/design-tokens';

export interface RdsCompMapProps extends RdsStylingProps {
    title?: React.ReactNode,
    mapList: Array<{ country: string; value: number }>,
    color: string,
    mapType?: 'default' | 'heatmap'
}

type WorldMapStylingContext = {
  country: string;
  countryValue: number;
  minValue: number;
  maxValue: number;
};

const RdsCompMap = React.forwardRef<HTMLDivElement, RdsCompMapProps>(function RdsCompMap(props, ref) {
    const { mapType = 'default', className, sx, style } = props;
    const themeMode = useChartThemeMode();
    const isDarkTheme = themeMode === 'dark';
    const cssColors = React.useMemo(() => ({
        background: getCSSVar('--rds-background-surface'),
        highlight: getCSSVar('--rds-info-main'),
        stroke: getCSSVar('--rds-success-main'),
        border: getCSSVar('--rds-border-default'),
    }), [themeMode]);
    const mapBackgroundColor = cssColors.background;

    const defaultStylingFunction = (context: WorldMapStylingContext) => {
        const range = context.maxValue - context.minValue;
        const rawNormalized =
            range > 0 ? (context.countryValue - context.minValue) / range : 0;
        const normalizedValue = Number.isFinite(rawNormalized) ? rawNormalized : 0;
        const minOpacity = isDarkTheme ? 0.35 : 0.1;
        const opacityLevel = minOpacity + ((1 - minOpacity) * normalizedValue);
        const highlightFill = cssColors.highlight;
        const strokeColor = cssColors.stroke;
        return {
            fill: context.country === "US" ? highlightFill : props.color,
            fillOpacity: opacityLevel,
            stroke: strokeColor,
            strokeWidth: 1,
            strokeOpacity: isDarkTheme ? 0.35 : 0.2,
            cursor: "pointer"
        }
    }

    const heatMapPalette = componentTokens.map?.heatmapPalette ||
        Object.values(mapTokens.heatmap);

    const interpolateColor = (t: number) => {
        if (t <= 0) return heatMapPalette[0];
        if (t >= 1) return heatMapPalette[heatMapPalette.length - 1];

        const scaled = t * (heatMapPalette.length - 1);
        const idx = Math.floor(scaled);
        const frac = scaled - idx;

        const hexToRgb = (hex: string) => {
            const h = hex.replace('#', '');
            const bigint = Number.parseInt(h, 16);
            return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
        }

        const rgbToHex = (r: number, g: number, b: number) => {
            const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
            return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
        }

        const a = hexToRgb(heatMapPalette[idx]);
        const b = hexToRgb(heatMapPalette[idx + 1]);
        const r = a[0] + (b[0] - a[0]) * frac;
        const g = a[1] + (b[1] - a[1]) * frac;
        const bl = a[2] + (b[2] - a[2]) * frac;
        return rgbToHex(r, g, bl);
    }

    const heatMapStylingFunction = (context: WorldMapStylingContext) => {
        const rawIntensity = (context.countryValue - context.minValue) / (context.maxValue - context.minValue);
        const intensity = Number.isFinite(rawIntensity) ? rawIntensity : 0;
        const color = interpolateColor(intensity);
        return {
            fill: color,
            fillOpacity: 0.7 + (0.3 * intensity),
            stroke: cssColors.border,
            strokeWidth: 0.5,
            strokeOpacity: 0.7,
            cursor: 'pointer'
        }
    }

    const stylingFunction = mapType === 'heatmap' ? heatMapStylingFunction : defaultStylingFunction;

    const getMapSize = (): "sm" | "md" | "lg" | "xl" | "xxl" | "responsive" | undefined => {
        if (typeof window !== 'undefined') {
            const width = globalThis.innerWidth;
            if (width <= 320) return 'responsive';
            if (width <= 414) return 'responsive';
            if (width <= 768) return 'md';
            return 'lg';
        }
        return 'responsive';
    };

    const [mapSize, setMapSize] = React.useState<"sm" | "md" | "lg" | "xl" | "xxl" | "responsive" | undefined>(getMapSize);

    React.useEffect(() => {
        const handleResize = () => {
            setMapSize(getMapSize());
        };

        if (typeof window !== 'undefined') {
            globalThis.addEventListener('resize', handleResize);
            return () => globalThis.removeEventListener('resize', handleResize);
        }
    }, []);

    return (
        <Box ref={ref} className={joinClassNames(`rds-comp-map ${mapType === 'heatmap' ? 'rds-comp-map--heatmap' : ''}`, className)} sx={sx} style={style}>
            {props.title && (
                <div className="rds-comp-map__label">{props.title}</div>
            )}
            <div className="rds-comp-map__center">
                <div style={{ 
                    width: '100%', 
                    height: 'auto', 
                    overflow: 'visible',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-start'
                }}>
                    <WorldMap 
                        styleFunction={stylingFunction as any} 
                        color={props.color}
                        backgroundColor={mapBackgroundColor}
                        title="" 
                        value-suffix="people" 
                        size={mapSize} 
                        data={props.mapList as any} 
                    />
                </div>
            </div>
        </Box>
    );
});
RdsCompMap.displayName = "RdsCompMap";
export default RdsCompMap;
