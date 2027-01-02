
from kivy.app import App
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.textinput import TextInput
from kivy.uix.button import Button
import yt_dlp

class DownloaderApp(App):
    def build(self):
        layout = BoxLayout(orientation='vertical')
        self.url_input = TextInput(hint_text='මෙහි URL එක අලවන්න', multiline=False)
        download_btn = Button(text='Download')
        
        download_btn.bind(on_release=self.start_download)
        
        layout.add_widget(self.url_input)
        layout.add_widget(download_btn)
        return layout

    def start_download(self, instance):
        url = self.url_input.text
        if url:
            ydl_opts = {'format': 'best', 'outtmpl': '%(title)s.%(ext)s'}
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                ydl.download([url])

if __name__ == '__main__':
    DownloaderApp().run()
