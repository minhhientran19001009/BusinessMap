<?php

namespace App\Filament\Resources\Countries;

use App\Filament\Resources\Countries\Pages\ManageCountries;
use App\Models\Country;
use BackedEnum;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteAction;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class CountryResource extends Resource
{
    protected static ?string $model = Country::class;

    protected static ?string $navigationLabel = 'Quốc gia';
    protected static ?string $pluralLabel = 'Danh sách quốc gia';
    protected static ?string $modelLabel = 'Quốc gia';

    protected static string|BackedEnum|null $navigationIcon = 'heroicon-o-flag';

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')
                    ->label('Tên quốc gia')
                    ->required(),
                Select::make('flag_code')
                    ->label('Chọn quốc kỳ')
                    ->options([
                        'vn' => '🇻🇳 Việt Nam',
                        'jp' => '🇯🇵 Nhật Bản',
                        'kr' => '🇰🇷 Hàn Quốc',
                        'us' => '🇺🇸 Hoa Kỳ',
                        'cn' => '🇨🇳 Trung Quốc',
                        'sg' => '🇸🇬 Singapore',
                        'de' => '🇩🇪 Đức',
                        'fr' => '🇫🇷 Pháp',
                        'gb' => '🇬🇧 Vương Quốc Anh',
                        'th' => '🇹🇭 Thái Lan',
                        'la' => '🇱🇦 Lào',
                        'kh' => '🇰🇭 Campuchia',
                        'tw' => '🇹🇼 Đài Loan',
                    ])
                    ->searchable()
                    ->native(false)
                    ->placeholder('Chọn một quốc gia...')
                    ->default(null),
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->recordTitleAttribute('name')
            ->columns([
                TextColumn::make('stt')
                    ->label('STT')
                    ->rowIndex(),
                TextColumn::make('name')
                    ->label('Tên quốc gia')
                    ->searchable(),
                TextColumn::make('flag_code')
                    ->label('Mã quốc kỳ')
                    ->searchable(),
                TextColumn::make('created_at')
                    ->dateTime()
                    ->sortable()
                    ->toggleable(isToggledHiddenByDefault: true),
                TextColumn::make('updated_at')
                    ->dateTime()
                    ->sortable()
                    ->toggleable(isToggledHiddenByDefault: true),
            ])
            ->filters([
                //
            ])
            ->recordActions([
                EditAction::make(),
                DeleteAction::make(),
            ])
            ->toolbarActions([
                BulkActionGroup::make([
                    DeleteBulkAction::make(),
                ]),
            ]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ManageCountries::route('/'),
        ];
    }
}
