<?php

namespace App\Filament\Resources\Companies;

use App\Filament\Resources\Companies\Pages\ManageCompanies;
use App\Models\Company;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteAction;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Hidden;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\ViewField;
use Filament\Schemas\Components\Section;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class CompanyResource extends Resource
{
    protected static ?string $model = Company::class;
    
    protected static ?string $navigationLabel = 'Doanh nghiệp';
    protected static ?string $pluralLabel = 'Danh sách doanh nghiệp';
    protected static ?string $modelLabel = 'Doanh nghiệp';

    protected static string|BackedEnum|null $navigationIcon = 'heroicon-o-building-office-2';

    protected static ?string $recordTitleAttribute = 'name';

    public static function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                Section::make('Thông tin chung')
                    ->columns(2)
                    ->components([
                        TextInput::make('name')
                            ->label('Tên doanh nghiệp')
                            ->required(),
                        Select::make('country_id')
                            ->label('Quốc gia')
                            ->relationship('country', 'name')
                            ->searchable()
                            ->preload()
                            ->required(),
                        Select::make('administrative_unit_id')
                            ->label('Địa giới hành chính')
                            ->relationship('administrativeUnit', 'name')
                            ->searchable()
                            ->preload()
                            ->required()
                            ->disabled()
                            ->dehydrated()
                            ->placeholder('Tự động xác định từ tọa độ...'),
                        TextInput::make('tax_code')
                            ->label('Mã số thuế')
                            ->default(null),
                        TextInput::make('industry')
                            ->label('Ngành nghề')
                            ->default(null),
                        TextInput::make('phone')
                            ->label('Điện thoại')
                            ->tel()
                            ->default(null),
                        TextInput::make('email')
                            ->label('Email')
                            ->email()
                            ->default(null),
                        TextInput::make('website')
                            ->label('Website')
                            ->url()
                            ->default(null),
                        FileUpload::make('image')
                            ->label('Ảnh đại diện')
                            ->image()
                            ->disk('public')
                            ->directory('companies')
                            ->default(null),
                        TextInput::make('representative')
                            ->label('Người đại diện')
                            ->default(null),
                        TextInput::make('address')
                            ->label('Địa chỉ')
                            ->default(null),
                        Select::make('status')
                            ->label('Trạng thái')
                            ->options([
                                'active' => 'Đang hoạt động',
                                'inactive' => 'Ngừng hoạt động',
                            ])
                            ->required()
                            ->default('active'),
                    ]),
                Section::make('Vị trí')
                    ->components([
                        TextInput::make('coordinates')
                            ->label('Tọa độ (Vĩ độ, Kinh độ)')
                            ->placeholder('ví dụ: 20.5409, 105.9169')
                            ->reactive()
                            ->dehydrated(false)
                            ->suffixAction(
                                Action::make('useCurrentLocation')
                                    ->icon('heroicon-m-map-pin')
                                    ->tooltip('Lấy vị trí hiện tại')
                                    ->alpineClickHandler('$dispatch(\'use-current-location\')'),
                                isInline: true,
                            )
                            ->afterStateHydrated(function ($set, $record) {
                                if ($record) {
                                    $set('coordinates', "{$record->lat},{$record->lng}");
                                }
                            })
                            ->afterStateUpdated(function ($state, $set) {
                                if (blank($state)) {
                                    $set('lat', null);
                                    $set('lng', null);
                                    $set('administrative_unit_id', null);

                                    return;
                                }

                                if (str_contains($state, ',')) {
                                    [$lat, $lng] = explode(',', $state);
                                    $lat = trim($lat);
                                    $lng = trim($lng);
                                    $set('lat', $lat);
                                    $set('lng', $lng);

                                    // Auto detect admin unit
                                    $unitId = \App\Services\GeoService::findAdminUnitByCoordinates((float)$lat, (float)$lng);
                                    if ($unitId) {
                                        $set('administrative_unit_id', $unitId);
                                    }
                                }
                            })
                            ->live(onBlur: true),
                        Hidden::make('lat'),
                        Hidden::make('lng'),
                        ViewField::make('map')
                            ->label('Chọn vị trí trên bản đồ')
                            ->view('filament.forms.components.map-picker')
                            ->dehydrated(false),
                    ]),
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
                    ->label('Tên doanh nghiệp')
                    ->searchable(),
                TextColumn::make('country.name')
                    ->label('Quốc gia')
                    ->sortable(),
                TextColumn::make('administrativeUnit.name')
                    ->label('Địa giới')
                    ->sortable()
                    ->searchable(),
                TextColumn::make('tax_code')
                    ->label('Mã số thuế')
                    ->searchable(),
                TextColumn::make('industry')
                    ->label('Ngành nghề')
                    ->searchable(),
                IconColumn::make('status')
                    ->label('Trạng thái')
                    ->options([
                        'heroicon-o-check-circle' => 'active',
                        'heroicon-o-x-circle' => 'inactive',
                    ])
                    ->colors([
                        'success' => 'active',
                        'danger' => 'inactive',
                    ]),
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
                \Filament\Tables\Filters\SelectFilter::make('administrative_unit_id')
                    ->label('Địa giới hành chính')
                    ->relationship('administrativeUnit', 'name')
                    ->searchable()
                    ->preload(),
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
            'index' => ManageCompanies::route('/'),
        ];
    }
}
